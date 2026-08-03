import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { generateInvoiceForVisit } from '../billing/invoice-generator';
import { PrismaService } from '../prisma/prisma.service';
import { CheckInVisitDto } from './dto/check-in-visit.dto';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateGuestVisitDto } from './dto/create-guest-visit.dto';
import { CreateWalkInVisitDto } from './dto/create-walkin-visit.dto';
import { SubmitConsultationDto } from './dto/submit-consultation.dto';

type ClaimFields = {
  bpjsCardNumber?: string;
  sepNumber?: string;
  referralNumber?: string;
  insuranceProvider?: string;
  policyNumber?: string;
  coverageLimit?: number;
};

@Injectable()
export class VisitsService {
  constructor(private readonly prisma: PrismaService) {}

  /// Dipakai checkInVisit (booking online, di-check-in belakangan) DAN createWalkInVisit
  /// (walk-in, langsung diverifikasi saat registrasi) — supaya aturan "field mana wajib
  /// tergantung paymentType" gak nyimpang antara dua alur itu.
  private assertClaimFieldsPresent(paymentType: string, dto: ClaimFields) {
    if (paymentType === 'BPJS' && !dto.bpjsCardNumber) {
      throw new BadRequestException('Nomor kartu BPJS wajib diisi buat booking pembayaran BPJS');
    }
    if (paymentType === 'INSURANCE' && (!dto.insuranceProvider || !dto.policyNumber)) {
      throw new BadRequestException('Nama penyedia & nomor polis asuransi wajib diisi buat booking pembayaran asuransi');
    }
  }

  /// UPSERT (bukan create polos) — sengaja, karena claim buat 1 Visit sekarang bisa lahir di
  /// DUA titik berbeda: (1) pasien isi sendiri opsional saat booking online (createBooking/
  /// createGuestBooking), (2) staf isi/konfirmasi saat check-in (checkInVisit) atau walk-in
  /// (createWalkInVisit — selalu fresh, upsert di situ efektif jadi create biasa). Kalau claim
  /// dari titik (1) sudah ada duluan, titik (2) di-treat sebagai KOREKSI staf (mis. pasien
  /// salah ketik, atau kartu fisik ternyata beda), bukan gagal karena unique constraint.
  private async upsertClaimIfNeeded(
    tx: Prisma.TransactionClient,
    visitId: string,
    paymentType: string,
    dto: ClaimFields,
  ) {
    if (paymentType === 'BPJS' && dto.bpjsCardNumber) {
      await tx.bpjsClaim.upsert({
        where: { visitId },
        create: { visitId, bpjsCardNumber: dto.bpjsCardNumber, sepNumber: dto.sepNumber, referralNumber: dto.referralNumber },
        update: { bpjsCardNumber: dto.bpjsCardNumber, sepNumber: dto.sepNumber, referralNumber: dto.referralNumber },
      });
    } else if (paymentType === 'INSURANCE' && dto.insuranceProvider && dto.policyNumber) {
      await tx.insuranceClaim.upsert({
        where: { visitId },
        create: { visitId, insuranceProvider: dto.insuranceProvider, policyNumber: dto.policyNumber, coverageLimit: dto.coverageLimit },
        update: { insuranceProvider: dto.insuranceProvider, policyNumber: dto.policyNumber, coverageLimit: dto.coverageLimit },
      });
    }
  }

  /// Nomor antrian per DOKTER per HARI INI — sengaja dihitung dari MAX bukan COUNT (biar aman
  /// kalau ada Visit yang batal DI TENGAH antrian, nomornya nggak dipakai ulang buat pasien
  /// beda). Dipanggil di DALAM transaction yang sama dengan create/update Visit-nya supaya
  /// dua check-in nyaris bersamaan tetap kebagian nomor berbeda (Postgres row lock dari
  /// UPDATE/INSERT yang sama-sama baca tabel ini).
  private async nextQueueNumber(tx: Prisma.TransactionClient, doctorId: string) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const result = await tx.visit.aggregate({
      where: { doctorId, visitDate: { gte: startOfDay, lt: endOfDay }, queueNumber: { not: null } },
      _max: { queueNumber: true },
    });
    return (result._max.queueNumber ?? 0) + 1;
  }

  /// Isi PatientProfile.nik sambil cocokkan KTP fisik saat check-in/registrasi walk-in — SENGAJA
  /// TIDAK bisa diisi pasien sendiri lewat form publik (lihat CreatePatientProfileDto), NIK
  /// cuma masuk lewat sini. `nik` opsional (lihat CheckInVisitDto) jadi method ini no-op kalau
  /// kosong. Kalau NIK ini ternyata sudah kepakai PatientProfile LAIN — kemungkinan ada 2
  /// identitas buat orang yang sama (mis. beda nomor HP tiap kunjungan) — jangan diam-diam
  /// ditimpa, lempar error biar staf sadar & cek manual (BUKAN auto-merge, itu fitur terpisah).
  private async updatePatientNik(tx: Prisma.TransactionClient, patientProfileId: string, nik?: string) {
    if (!nik) return;
    try {
      await tx.patientProfile.update({ where: { id: patientProfileId }, data: { nik } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException(
          'NIK ini sudah terdaftar di identitas pasien lain — kemungkinan pasien ini punya 2 identitas berbeda (mis. pernah pakai nomor HP lain), mohon cek manual sebelum lanjut',
        );
      }
      throw err;
    }
  }

  async createBooking(patientProfileId: string, dto: CreateBookingDto) {
    const doctor = await this.prisma.doctorProfile.findUnique({ where: { id: dto.doctorId } });
    if (!doctor || doctor.tenantId !== dto.tenantId) {
      throw new NotFoundException('Dokter tidak ditemukan di klinik ini');
    }
    if (!doctor.isActive) {
      throw new ConflictException('Dokter ini sedang tidak aktif');
    }

    return this.prisma.$transaction(async (tx) => {
      const visit = await tx.visit.create({
        data: {
          tenantId: dto.tenantId,
          patientProfileId,
          doctorId: dto.doctorId,
          paymentType: dto.paymentType,
          visitDate: new Date(dto.visitDate),
          status: 'scheduled',
        },
      });
      // Opsional — kalau pasien isi nomor BPJS/polis di sini, tersimpan tapi TETAP dicek
      // ulang staf saat check-in (assertClaimFieldsPresent + upsert lagi di checkInVisit).
      await this.upsertClaimIfNeeded(tx, visit.id, dto.paymentType, dto);
      return visit;
    });
  }

  /// Booking guest dari public-site /pasien — PUBLIK, tanpa JWT (lihat catatan keamanan di
  /// CreateGuestVisitDto). Beda dari createBooking di atas (itu wajib JWT pasien login,
  /// patientProfileId dari token) — di sini patientProfileId dari body, jadi minimal harus
  /// dicek PatientProfile itu MASIH guest (belum klaim akun/passwordHash kosong) supaya
  /// endpoint publik ini tidak bisa dipakai bikin booking atas nama akun yang sudah diklaim
  /// orang lain.
  async createGuestBooking(dto: CreateGuestVisitDto) {
    const patient = await this.prisma.patientProfile.findUnique({
      where: { id: dto.patientProfileId },
      include: { user: true },
    });
    if (!patient) {
      throw new NotFoundException('Pasien tidak ditemukan');
    }
    if (patient.user.passwordHash) {
      throw new ConflictException('Pasien ini sudah punya akun terdaftar — silakan booking lewat login di Portal Pasien');
    }

    const doctor = await this.prisma.doctorProfile.findUnique({ where: { id: dto.doctorId } });
    if (!doctor || doctor.tenantId !== dto.tenantId) {
      throw new NotFoundException('Dokter tidak ditemukan di klinik ini');
    }
    if (!doctor.isActive) {
      throw new ConflictException('Dokter ini sedang tidak aktif');
    }

    return this.prisma.$transaction(async (tx) => {
      const visit = await tx.visit.create({
        data: {
          tenantId: dto.tenantId,
          patientProfileId: dto.patientProfileId,
          doctorId: dto.doctorId,
          paymentType: dto.paymentType,
          visitDate: new Date(dto.visitDate),
          status: 'scheduled',
        },
      });
      await this.upsertClaimIfNeeded(tx, visit.id, dto.paymentType, dto);
      return visit;
    });
  }

  /// Registrasi Walk-In (staf) — patientProfileId sudah ada duluan (dari POST /patients/guest),
  /// dokter sudah dipilih dari GET /doctors/available (kefilter poli+kuota hari ini di FE), tapi
  /// tetap DIVALIDASI ULANG di sini (defense-in-depth, hindari race condition kuota kepenuhan
  /// antar dua staf yang daftarin pasien di poli sama nyaris bersamaan).
  /// Visit lahir LANGSUNG berstatus "ongoing" (bukan "scheduled") — beda dari createBooking
  /// (booking online) yang masih nunggu di-check-in belakangan lewat checkInVisit. Pasien
  /// walk-in kan fisiknya sudah di depan staf saat registrasi, jadi BPJS/asuransi langsung
  /// diverifikasi saat itu juga (lihat CreateWalkInVisitDto) — tidak pernah mampir ke antrean
  /// Check-In (GET /visits/checkin-queue), yang jadi khusus buat booking online.
  async createWalkInVisit(tenantId: string, dto: CreateWalkInVisitDto) {
    const doctor = await this.prisma.doctorProfile.findUnique({ where: { id: dto.doctorId } });
    if (!doctor || doctor.tenantId !== tenantId) {
      throw new NotFoundException('Dokter tidak ditemukan di klinik ini');
    }
    if (!doctor.isActive) {
      throw new ConflictException('Dokter ini sedang tidak aktif');
    }
    const patient = await this.prisma.patientProfile.findUnique({ where: { id: dto.patientProfileId } });
    if (!patient) {
      throw new NotFoundException('Pasien tidak ditemukan');
    }

    const jsDay = new Date().getDay();
    const dayOfWeek = jsDay === 0 ? 7 : jsDay;
    const schedules = await this.prisma.doctorSchedule.findMany({
      where: { tenantId, doctorId: dto.doctorId, dayOfWeek },
    });
    const quota = schedules.reduce((sum, s) => sum + s.patientQuota, 0);
    if (quota === 0) {
      throw new ConflictException('Dokter ini tidak ada jadwal praktik hari ini');
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);
    const booked = await this.prisma.visit.count({
      where: { doctorId: dto.doctorId, visitDate: { gte: startOfDay, lt: endOfDay }, status: { not: 'cancelled' } },
    });
    if (booked >= quota) {
      throw new ConflictException('Kuota dokter ini sudah penuh hari ini');
    }
    this.assertClaimFieldsPresent(dto.paymentType, dto);

    return this.prisma.$transaction(async (tx) => {
      const queueNumber = await this.nextQueueNumber(tx, dto.doctorId);
      const visit = await tx.visit.create({
        data: {
          tenantId,
          patientProfileId: dto.patientProfileId,
          doctorId: dto.doctorId,
          paymentType: dto.paymentType,
          visitDate: new Date(),
          status: 'ongoing',
          queueNumber,
        },
      });
      await this.upsertClaimIfNeeded(tx, visit.id, dto.paymentType, dto);
      await this.updatePatientNik(tx, dto.patientProfileId, dto.nik);
      return visit;
    });
  }

  async listMyVisits(patientProfileId: string) {
    const visits = await this.prisma.visit.findMany({
      where: { patientProfileId },
      orderBy: { visitDate: 'desc' },
    });
    if (visits.length === 0) return [];

    // Visit.tenantId/doctorId sengaja plain String (bukan relasi Prisma), konsisten
    // dengan pola tenantId di tabel lain — jadi di-join manual di sini, bukan `include`.
    const tenantIds = [...new Set(visits.map((v) => v.tenantId))];
    const doctorIds = [...new Set(visits.map((v) => v.doctorId))];

    const [clinics, doctors] = await Promise.all([
      this.prisma.clinic.findMany({ where: { id: { in: tenantIds } } }),
      this.prisma.doctorProfile.findMany({
        where: { id: { in: doctorIds } },
        include: { specialization: true },
      }),
    ]);
    const clinicById = new Map(clinics.map((c) => [c.id, c]));
    const doctorById = new Map(doctors.map((d) => [d.id, d]));

    return visits.map((v) => {
      const clinic = clinicById.get(v.tenantId);
      const doctor = doctorById.get(v.doctorId);
      return {
        id: v.id,
        visitDate: v.visitDate,
        status: v.status,
        paymentType: v.paymentType,
        clinic: clinic ? { id: clinic.id, name: clinic.name } : null,
        doctor: doctor
          ? { id: doctor.id, fullName: doctor.fullName, specialization: doctor.specialization.name }
          : null,
      };
    });
  }

  /// Ringkasan kunjungan hari ini buat dashboard dokter (clinic-console tampilan dokter,
  /// bukan tampilan pasien) — staffProfileId dari JWT, di-lookup ke DoctorProfile lewat
  /// DoctorProfile.staffProfileId (relasi opsional, lihat schema.prisma). Kalau akun staff
  /// ini belum di-link ke DoctorProfile manapun (mis. NURSE/ADMIN, atau DOCTOR yang belum
  /// di-setup master datanya), lempar NotFoundException.
  async getDoctorTodaySummary(staffProfileId: string, tenantId: string) {
    const doctor = await this.prisma.doctorProfile.findUnique({ where: { staffProfileId } });
    if (!doctor || doctor.tenantId !== tenantId) {
      throw new NotFoundException('Akun ini belum terhubung ke profil dokter manapun');
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const visits = await this.prisma.visit.findMany({
      where: { doctorId: doctor.id, visitDate: { gte: startOfDay, lt: endOfDay } },
      select: { status: true },
    });

    const byStatus = visits.reduce<Record<string, number>>((acc, v) => {
      acc[v.status] = (acc[v.status] ?? 0) + 1;
      return acc;
    }, {});

    return {
      doctor: { id: doctor.id, fullName: doctor.fullName },
      today: {
        total: visits.length,
        scheduled: byStatus['scheduled'] ?? 0,
        completed: byStatus['completed'] ?? 0,
        cancelled: byStatus['cancelled'] ?? 0,
      },
    };
  }

  /// Ringkasan kunjungan hari ini SE-TENANT (lintas dokter) — dashboard staf Admin
  /// (registrasi/panggil antrean/check-in). Beda dari getDoctorTodaySummary di atas yang
  /// scope-nya per-dokter; di sini semua Visit tenant ini hari ini, plus breakdown
  /// paymentType (BPJS/INSURANCE/GENERAL) — berguna buat "pasien ini bayar pakai apa".
  async getTenantTodaySummary(tenantId: string) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const visits = await this.prisma.visit.findMany({
      where: { tenantId, visitDate: { gte: startOfDay, lt: endOfDay } },
      select: { status: true, paymentType: true },
    });

    const byStatus = visits.reduce<Record<string, number>>((acc, v) => {
      acc[v.status] = (acc[v.status] ?? 0) + 1;
      return acc;
    }, {});
    const byPaymentType = visits.reduce<Record<string, number>>((acc, v) => {
      acc[v.paymentType] = (acc[v.paymentType] ?? 0) + 1;
      return acc;
    }, {});

    // All-time (BUKAN cuma hari ini seperti field `today` di atas) — distinct patientProfileId
    // yang pernah punya Visit di tenant ini, dipakai stat "Total Pasien" Dashboard KPI CLINIC_ADMIN.
    const distinctPatients = await this.prisma.visit.findMany({
      where: { tenantId },
      distinct: ['patientProfileId'],
      select: { patientProfileId: true },
    });

    return {
      today: {
        total: visits.length,
        scheduled: byStatus['scheduled'] ?? 0,
        ongoing: byStatus['ongoing'] ?? 0,
        completed: byStatus['completed'] ?? 0,
        cancelled: byStatus['cancelled'] ?? 0,
        byPaymentType: {
          BPJS: byPaymentType['BPJS'] ?? 0,
          INSURANCE: byPaymentType['INSURANCE'] ?? 0,
          GENERAL: byPaymentType['GENERAL'] ?? 0,
        },
      },
      totalPatients: distinctPatients.length,
    };
  }

  /// Feed "Aktivitas Terbaru" buat Dashboard KPI CLINIC_ADMIN — Visit terbaru SE-TENANT (lintas
  /// dokter, lintas status), diurutkan createdAt desc. BUKAN audit log lengkap (AuditLog belum
  /// ada penulisnya sama sekali, lihat CLAUDE.md) — ini representasi "pendaftaran/kunjungan
  /// pasien" dari tabel Visit yang memang sudah punya createdAt, bukan klaim mencakup semua
  /// jenis aktivitas (mis. perubahan stok obat/Master Role tidak tercermin di sini).
  async getRecentActivity(tenantId: string, limit = 8) {
    const visits = await this.prisma.visit.findMany({
      where: { tenantId },
      include: { patientProfile: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return visits.map((v) => ({
      id: v.id,
      patientName: v.patientProfile.fullName,
      status: v.status,
      paymentType: v.paymentType,
      createdAt: v.createdAt,
    }));
  }

  /// Antrean check-in hari ini (status masih "scheduled") — dipakai CheckInPage staf Admin.
  /// Visit.doctorId sengaja plain String (bukan relasi Prisma, lihat catatan listMyVisits di
  /// atas), jadi doctor di-join manual; patientProfile relasi Prisma beneran jadi bisa `include`.
  async listCheckInQueue(tenantId: string) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    // Sengaja tidak filter dari mana booking-nya datang (walk-in / patient-portor login /
    // guest public-site) — status "scheduled" hari ini ya masuk antrean, apa pun channel-nya.
    const visits = await this.prisma.visit.findMany({
      where: { tenantId, status: 'scheduled', visitDate: { gte: startOfDay, lt: endOfDay } },
      include: {
        patientProfile: { include: { user: { select: { phone: true, passwordHash: true } } } },
        // Klaim BUAT VISIT INI SENDIRI — beda dari lastBpjsByPatient/lastInsuranceByPatient di
        // bawah (itu dari kunjungan LAIN sebelumnya). Bisa sudah terisi kalau pasien isi sendiri
        // pas booking online (lihat createBooking/createGuestBooking).
        bpjsClaim: true,
        insuranceClaim: true,
      },
      orderBy: { visitDate: 'asc' },
    });
    if (visits.length === 0) return [];

    const doctorIds = [...new Set(visits.map((v) => v.doctorId))];
    const doctors = await this.prisma.doctorProfile.findMany({ where: { id: { in: doctorIds } } });
    const doctorById = new Map(doctors.map((d) => [d.id, d]));

    // "Pasien lama" = pernah punya MedicalRecord DI TENANT INI (pernah benar-benar
    // dikonsultasi dokter di klinik ini) — bukan cuma pernah booking/Visit apa saja.
    const patientProfileIds = [...new Set(visits.map((v) => v.patientProfileId))];
    const medicalRecordCounts = await this.prisma.medicalRecord.groupBy({
      by: ['patientProfileId'],
      where: { tenantId, patientProfileId: { in: patientProfileIds } },
      _count: { _all: true },
    });
    const hasHistorySet = new Set(medicalRecordCounts.map((m) => m.patientProfileId));

    // Nomor kartu BPJS/polis asuransi itu atribut PASIEN, bukan per-kunjungan — pasien lama
    // yang sudah pernah verifikasi tidak perlu diketik ulang tiap check-in. Ambil claim
    // TERAKHIR (visitDate paling baru) per pasien DI TENANT INI (tenant-scoped, konsisten
    // dengan kebijakan RM/staff — lihat catatan hasMedicalHistory di atas), FE pre-fill field
    // ini tapi staf tetap wajib konfirmasi ulang (cocokkan kartu fisik) sebelum simpan — nomor
    // SEP/rujukan/coverageLimit SENGAJA tidak ikut di-reuse karena itu memang beda tiap kunjungan.
    const [priorBpjsClaims, priorInsuranceClaims] = await Promise.all([
      this.prisma.bpjsClaim.findMany({
        where: { visit: { tenantId, patientProfileId: { in: patientProfileIds } } },
        select: { bpjsCardNumber: true, visit: { select: { patientProfileId: true } } },
        orderBy: { visit: { visitDate: 'desc' } },
      }),
      this.prisma.insuranceClaim.findMany({
        where: { visit: { tenantId, patientProfileId: { in: patientProfileIds } } },
        select: { insuranceProvider: true, policyNumber: true, visit: { select: { patientProfileId: true } } },
        orderBy: { visit: { visitDate: 'desc' } },
      }),
    ]);
    const lastBpjsByPatient = new Map<string, string>();
    for (const claim of priorBpjsClaims) {
      if (!lastBpjsByPatient.has(claim.visit.patientProfileId)) {
        lastBpjsByPatient.set(claim.visit.patientProfileId, claim.bpjsCardNumber);
      }
    }
    const lastInsuranceByPatient = new Map<string, { provider: string; policyNumber: string }>();
    for (const claim of priorInsuranceClaims) {
      if (!lastInsuranceByPatient.has(claim.visit.patientProfileId)) {
        lastInsuranceByPatient.set(claim.visit.patientProfileId, {
          provider: claim.insuranceProvider,
          policyNumber: claim.policyNumber,
        });
      }
    }

    return visits.map((v) => ({
      id: v.id,
      visitDate: v.visitDate,
      paymentType: v.paymentType,
      // Sudah diisi pasien sendiri pas booking online (kalau ada) — beda dari
      // patient.lastBpjsCardNumber/lastInsurance di bawah (itu dari kunjungan LAIN).
      submittedOnline: {
        bpjsCardNumber: v.bpjsClaim?.bpjsCardNumber ?? null,
        insurance: v.insuranceClaim ? { provider: v.insuranceClaim.insuranceProvider, policyNumber: v.insuranceClaim.policyNumber } : null,
      },
      patient: {
        fullName: v.patientProfile.fullName,
        patientNumber: v.patientProfile.patientNumber,
        phone: v.patientProfile.user.phone,
        // true = pernah bikin akun+password (klaim akun via /auth/register atau daftar
        // langsung login patient-portal); false = masih murni guest (walk-in/public-site).
        hasAccount: Boolean(v.patientProfile.user.passwordHash),
        hasMedicalHistory: hasHistorySet.has(v.patientProfileId),
        nik: v.patientProfile.nik,
        lastBpjsCardNumber: lastBpjsByPatient.get(v.patientProfileId) ?? null,
        lastInsurance: lastInsuranceByPatient.get(v.patientProfileId) ?? null,
      },
      doctor: doctorById.has(v.doctorId)
        ? { id: doctorById.get(v.doctorId)!.id, fullName: doctorById.get(v.doctorId)!.fullName }
        : null,
    }));
  }

  /// Antrean konsultasi dokter hari ini (status "ongoing", dokter INI SAJA — staffProfileId dari
  /// JWT di-lookup ke DoctorProfile, pola sama getDoctorTodaySummary) — dipakai KonsultasiPage.
  /// Beda dari getDoctorTodaySummary (itu cuma angka rekap): di sini daftar pasien konkret yang
  /// lagi nunggu, diurutkan nomor antrian, biar dokter panggil berurutan.
  async listDoctorQueue(staffProfileId: string, tenantId: string) {
    const doctor = await this.prisma.doctorProfile.findUnique({ where: { staffProfileId } });
    if (!doctor || doctor.tenantId !== tenantId) {
      throw new NotFoundException('Akun ini belum terhubung ke profil dokter manapun');
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const visits = await this.prisma.visit.findMany({
      where: { doctorId: doctor.id, tenantId, status: 'ongoing', visitDate: { gte: startOfDay, lt: endOfDay } },
      include: { patientProfile: { select: { fullName: true, nik: true, patientNumber: true } } },
      orderBy: { queueNumber: 'asc' },
    });

    return visits.map((v) => ({
      id: v.id,
      queueNumber: v.queueNumber,
      paymentType: v.paymentType,
      calledAt: v.calledAt,
      patient: { fullName: v.patientProfile.fullName, nik: v.patientProfile.nik, patientNumber: v.patientProfile.patientNumber },
    }));
  }

  /// Dokter klik "Panggil" (KonsultasiPage) — cuma nyetel timestamp, TIDAK mengubah `status`.
  /// Guard identitas sama seperti submitConsultation/listDoctorQueue. Boleh dipanggil ulang
  /// (mis. pasien belum masuk-masuk) — setiap klik nge-update `calledAt` ke waktu sekarang.
  async callPatient(staffProfileId: string, tenantId: string, visitId: string) {
    const doctor = await this.prisma.doctorProfile.findUnique({ where: { staffProfileId } });
    if (!doctor || doctor.tenantId !== tenantId) {
      throw new NotFoundException('Akun ini belum terhubung ke profil dokter manapun');
    }
    const visit = await this.prisma.visit.findUnique({ where: { id: visitId } });
    if (!visit || visit.tenantId !== tenantId) {
      throw new NotFoundException('Kunjungan tidak ditemukan di klinik ini');
    }
    if (visit.doctorId !== doctor.id) {
      throw new ForbiddenException('Kunjungan ini bukan pasien Anda');
    }
    if (visit.status !== 'ongoing') {
      throw new ConflictException('Kunjungan ini bukan sedang dalam antrean');
    }
    return this.prisma.visit.update({ where: { id: visitId }, data: { calledAt: new Date() } });
  }

  /// Antrean hari ini yang SUDAH punya nomor antrian (status "ongoing"/"completed") — beda dari
  /// listCheckInQueue di atas (itu status "scheduled", BELUM punya nomor antrian). Dipakai
  /// JadwalAntreanPage staf Admin — gabungan hasil walk-in (langsung "ongoing" saat registrasi)
  /// dan booking online yang sudah di-check-in, diurutkan nomor antrian.
  async listTodayQueue(tenantId: string) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const visits = await this.prisma.visit.findMany({
      where: {
        tenantId,
        status: { in: ['ongoing', 'completed'] },
        queueNumber: { not: null },
        visitDate: { gte: startOfDay, lt: endOfDay },
      },
      include: { patientProfile: { select: { fullName: true, patientNumber: true } } },
      orderBy: { queueNumber: 'asc' },
    });
    if (visits.length === 0) return [];

    const doctorIds = [...new Set(visits.map((v) => v.doctorId))];
    const doctors = await this.prisma.doctorProfile.findMany({ where: { id: { in: doctorIds } } });
    const doctorById = new Map(doctors.map((d) => [d.id, d]));

    return visits.map((v) => ({
      id: v.id,
      queueNumber: v.queueNumber,
      status: v.status,
      calledAt: v.calledAt,
      visitDate: v.visitDate,
      patientName: v.patientProfile.fullName,
      patientNumber: v.patientProfile.patientNumber,
      doctor: doctorById.has(v.doctorId) ? { id: doctorById.get(v.doctorId)!.id, fullName: doctorById.get(v.doctorId)!.fullName } : null,
    }));
  }

  /// Check-in: input manual nomor BPJS/asuransi (BELUM ada integrasi VClaim/SatuSehat, lihat
  /// catatan gap di CLAUDE.md) + ubah status Visit dari "scheduled" ke "ongoing". Field yang
  /// wajib tergantung Visit.paymentType yang SUDAH terkunci sejak booking (bukan dipilih ulang
  /// di sini) — GENERAL tidak butuh BpjsClaim/InsuranceClaim sama sekali.
  async checkInVisit(tenantId: string, visitId: string, dto: CheckInVisitDto) {
    const visit = await this.prisma.visit.findUnique({ where: { id: visitId } });
    if (!visit || visit.tenantId !== tenantId) {
      throw new NotFoundException('Booking tidak ditemukan di klinik ini');
    }
    if (visit.status !== 'scheduled') {
      throw new ConflictException('Booking ini sudah diproses check-in atau sudah dibatalkan');
    }
    this.assertClaimFieldsPresent(visit.paymentType, dto);

    return this.prisma.$transaction(async (tx) => {
      await this.updatePatientNik(tx, visit.patientProfileId, dto.nik);
      await this.upsertClaimIfNeeded(tx, visitId, visit.paymentType, dto);
      const queueNumber = await this.nextQueueNumber(tx, visit.doctorId);
      return tx.visit.update({ where: { id: visitId }, data: { status: 'ongoing', queueNumber } });
    });
  }

  /// Dokter submit hasil konsultasi: bikin MedicalRecord, resep (kalau ada obat), lalu tutup
  /// Visit (status -> "completed"). Guard identitas SAMA seperti getDoctorTodaySummary/
  /// listDoctorQueue — bukan @RequirePermission, karena ini tindakan personal "dokter yang
  /// sedang login menangani visit miliknya sendiri", bukan hak admin-config.
  async submitConsultation(staffProfileId: string, tenantId: string, visitId: string, dto: SubmitConsultationDto) {
    const doctor = await this.prisma.doctorProfile.findUnique({ where: { staffProfileId } });
    if (!doctor || doctor.tenantId !== tenantId) {
      throw new NotFoundException('Akun ini belum terhubung ke profil dokter manapun');
    }

    const visit = await this.prisma.visit.findUnique({ where: { id: visitId } });
    if (!visit || visit.tenantId !== tenantId) {
      throw new NotFoundException('Kunjungan tidak ditemukan di klinik ini');
    }
    if (visit.doctorId !== doctor.id) {
      throw new ForbiddenException('Kunjungan ini bukan pasien Anda');
    }
    if (visit.status !== 'ongoing') {
      throw new ConflictException('Kunjungan ini sudah diselesaikan atau belum berstatus sedang berlangsung');
    }

    // Validasi medicineId SEBELUM masuk transaction — gagal cepat (404) tanpa perlu rollback
    // kalau ada obat nyasar/salah tenant.
    if (dto.items && dto.items.length > 0) {
      const medicineIds = [...new Set(dto.items.map((i) => i.medicineId))];
      const medicines = await this.prisma.medicine.findMany({ where: { id: { in: medicineIds }, tenantId } });
      if (medicines.length !== medicineIds.length) {
        throw new NotFoundException('Salah satu obat yang dipilih tidak ditemukan di klinik ini');
      }
    }

    // Sama alasannya kayak medicineId — validasi + ambil tarif (basePrice, atau override
    // DoctorTariff kalau dokter ini punya harga khusus) SEBELUM masuk transaction.
    let consultationCharge: { description: string; price: number } | null = null;
    if (dto.consultationTypeId) {
      const consultationType = await this.prisma.consultationType.findUnique({
        where: { id: dto.consultationTypeId },
      });
      if (!consultationType || consultationType.tenantId !== tenantId) {
        throw new NotFoundException('Jenis konsultasi tidak ditemukan di klinik ini');
      }
      const tariffOverride = await this.prisma.doctorTariff.findUnique({
        where: { doctorId_consultationTypeId: { doctorId: doctor.id, consultationTypeId: consultationType.id } },
      });
      consultationCharge = {
        description: consultationType.name,
        price: Number(tariffOverride?.price ?? consultationType.basePrice),
      };
    }

    const record = await this.prisma.$transaction(async (tx) => {
      const record = await tx.medicalRecord.create({
        data: {
          tenantId,
          visitId,
          patientProfileId: visit.patientProfileId,
          doctorId: doctor.id,
          chiefComplaint: dto.chiefComplaint,
          diagnosis: dto.diagnosis,
          icd10Code: dto.icd10Code,
          vitalSigns: dto.vitalSigns ? (dto.vitalSigns as unknown as Prisma.InputJsonValue) : undefined,
        },
      });

      if (dto.items && dto.items.length > 0) {
        await tx.prescription.create({
          data: {
            visitId,
            doctorId: doctor.id,
            items: { create: dto.items.map((i) => ({ medicineId: i.medicineId, dosage: i.dosage, quantity: i.quantity })) },
          },
        });
      }

      if (consultationCharge) {
        await tx.visitTransaction.create({
          data: {
            tenantId,
            visitId,
            type: 'CONSULTATION',
            refId: dto.consultationTypeId!,
            description: consultationCharge.description,
            price: consultationCharge.price,
            performedBy: doctor.id,
          },
        });
      }

      await tx.visit.update({ where: { id: visitId }, data: { status: 'completed' } });

      return record;
    });

    // Di luar transaction (butuh baca hasil commit) — no-op kalau masih ada resep PENDING,
    // nunggu Farmasi dispense dulu (lihat billing/invoice-generator.ts).
    await generateInvoiceForVisit(this.prisma, tenantId, visitId);

    return record;
  }

  async cancelVisit(patientProfileId: string, visitId: string) {
    const visit = await this.prisma.visit.findUnique({ where: { id: visitId } });
    if (!visit || visit.patientProfileId !== patientProfileId) {
      throw new NotFoundException('Booking tidak ditemukan');
    }
    if (visit.status !== 'scheduled') {
      throw new ConflictException('Booking ini sudah tidak bisa dibatalkan');
    }
    return this.prisma.visit.update({ where: { id: visitId }, data: { status: 'cancelled' } });
  }
}
