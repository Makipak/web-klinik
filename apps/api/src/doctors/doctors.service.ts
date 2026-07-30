import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDoctorScheduleDto } from './dto/create-doctor-schedule.dto';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { CreateSpecializationDto } from './dto/create-specialization.dto';
import { UpdateDoctorScheduleDto } from './dto/update-doctor-schedule.dto';
import { UpdateDoctorDto } from './dto/update-doctor.dto';
import { UpdateSpecializationDto } from './dto/update-specialization.dto';

@Injectable()
export class DoctorsService {
  constructor(private readonly prisma: PrismaService) {}

  // --- Specialization ---

  listSpecializations(tenantId: string) {
    return this.prisma.specialization.findMany({ where: { tenantId }, orderBy: { code: 'asc' } });
  }

  async createSpecialization(tenantId: string, dto: CreateSpecializationDto) {
    // Auto-generate kode "SP-XXX" berikutnya kalau tidak diisi manual. Retry beberapa kali
    // kalau kebentur race condition (dua admin nambah spesialisasi nyaris bersamaan) — jarang
    // terjadi tapi lebih aman daripada gagal total.
    const MAX_ATTEMPTS = 3;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const code = dto.code ?? (await this.generateNextSpecializationCode(tenantId));
      try {
        return await this.prisma.specialization.create({ data: { tenantId, name: dto.name, code } });
      } catch (err) {
        const isCodeConflict = err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
        if (!isCodeConflict) throw err;
        if (dto.code) throw new ConflictException('Kode spesialisasi tersebut sudah dipakai');
        // code auto-generate ternyata sudah kepakai (race condition) — coba generate lagi.
      }
    }
    throw new ConflictException('Gagal membuat kode spesialisasi otomatis, coba lagi');
  }

  private async generateNextSpecializationCode(tenantId: string): Promise<string> {
    const existing = await this.prisma.specialization.findMany({
      where: { tenantId, code: { startsWith: 'SP-' } },
      select: { code: true },
    });
    const maxNumber = existing.reduce((max, s) => {
      const match = /^SP-(\d+)$/.exec(s.code);
      const n = match ? parseInt(match[1], 10) : 0;
      return n > max ? n : max;
    }, 0);
    const next = maxNumber + 1;
    return `SP-${String(next).padStart(3, '0')}`;
  }

  async updateSpecialization(tenantId: string, id: string, dto: UpdateSpecializationDto) {
    await this.assertSpecializationBelongsToTenant(tenantId, id);
    try {
      return await this.prisma.specialization.update({ where: { id }, data: dto });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Kode spesialisasi tersebut sudah dipakai');
      }
      throw err;
    }
  }

  async deleteSpecialization(tenantId: string, id: string) {
    await this.assertSpecializationBelongsToTenant(tenantId, id);
    try {
      await this.prisma.specialization.delete({ where: { id } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
        throw new ConflictException('Spesialisasi ini masih dipakai oleh data dokter, tidak bisa dihapus');
      }
      throw err;
    }
  }

  // --- DoctorProfile ---

  listDoctors(tenantId: string) {
    return this.prisma.doctorProfile.findMany({
      where: { tenantId },
      include: { specialization: true, staffProfile: { include: { user: { select: { email: true } } } } },
      orderBy: { fullName: 'asc' },
    });
  }

  async createDoctor(tenantId: string, dto: CreateDoctorDto) {
    await this.assertSpecializationBelongsToTenant(tenantId, dto.specializationId);
    try {
      return await this.prisma.doctorProfile.create({
        data: { tenantId, ...dto },
        include: { specialization: true, staffProfile: { include: { user: { select: { email: true } } } } },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('NIK tersebut sudah terdaftar sebagai dokter di klinik ini');
      }
      throw err;
    }
  }

  async updateDoctor(tenantId: string, id: string, dto: UpdateDoctorDto) {
    await this.assertDoctorBelongsToTenant(tenantId, id);
    if (dto.specializationId) {
      await this.assertSpecializationBelongsToTenant(tenantId, dto.specializationId);
    }

    const { staffProfileId, ...rest } = dto;
    const data: Prisma.DoctorProfileUpdateInput = { ...rest };

    if (staffProfileId !== undefined) {
      data.staffProfile = staffProfileId === '' ? { disconnect: true } : { connect: await this.assertStaffAvailableForDoctor(tenantId, id, staffProfileId) };
    }

    try {
      return await this.prisma.doctorProfile.update({
        where: { id },
        data,
        include: { specialization: true, staffProfile: { include: { user: { select: { email: true } } } } },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Akun staf tersebut sudah dikaitkan ke dokter lain');
      }
      throw err;
    }
  }

  // Akun staf yang mau dikaitkan harus: ada, milik tenant yang sama, dan Role-nya berjenis
  // DOCTOR (RoleKind) — mencegah admin salah kaitkan akun Farmasi/Kasir ke DoctorProfile.
  private async assertStaffAvailableForDoctor(tenantId: string, doctorId: string, staffProfileId: string) {
    const staff = await this.prisma.staffProfile.findUnique({
      where: { id: staffProfileId },
      include: { role: true },
    });
    if (!staff || staff.tenantId !== tenantId) {
      throw new NotFoundException('Akun staf tidak ditemukan di klinik ini');
    }
    if (staff.role.kind !== 'DOCTOR') {
      throw new ConflictException('Akun staf yang dipilih bukan akun dengan Role bertipe Dokter');
    }
    return { id: staffProfileId };
  }

  /// Dokter yang jadwal praktik di poliId ini HARI INI (dayOfWeek dihitung dari tanggal
  /// server sekarang) dan sisa kuotanya masih > 0 — dipakai Registrasi Walk-In. Sengaja belum
  /// cek DoctorScheduleException (cuti/libur per tanggal) — model itu ada tapi endpoint/UI-nya
  /// belum dibuat sama sekali, lihat catatan gap di CLAUDE.md.
  /// bookedCount dihitung dari SEMUA Visit dokter itu hari ini (bukan per-slot jadwal, karena
  /// Visit tidak menyimpan referensi ke DoctorSchedule) — kalau dokter kebetulan punya lebih
  /// dari satu jadwal di poli+hari yang sama, quota-nya dijumlahkan.
  async listAvailableDoctors(tenantId: string, poliId: string) {
    await this.assertPoliBelongsToTenant(tenantId, poliId);

    const jsDay = new Date().getDay(); // 0=Minggu..6=Sabtu
    const dayOfWeek = jsDay === 0 ? 7 : jsDay; // konversi ke konvensi backend 1=Senin..7=Minggu

    const schedules = await this.prisma.doctorSchedule.findMany({
      where: { tenantId, poliId, dayOfWeek },
      include: { doctor: { include: { specialization: true } } },
    });
    const activeSchedules = schedules.filter((s) => s.doctor.isActive);
    if (activeSchedules.length === 0) return [];

    const doctorIds = [...new Set(activeSchedules.map((s) => s.doctorId))];

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const visitCounts = await this.prisma.visit.groupBy({
      by: ['doctorId'],
      where: {
        doctorId: { in: doctorIds },
        visitDate: { gte: startOfDay, lt: endOfDay },
        status: { not: 'cancelled' },
      },
      _count: { _all: true },
    });
    const bookedByDoctor = new Map(visitCounts.map((v) => [v.doctorId, v._count._all]));

    const quotaByDoctor = new Map<string, number>();
    for (const s of activeSchedules) {
      quotaByDoctor.set(s.doctorId, (quotaByDoctor.get(s.doctorId) ?? 0) + s.patientQuota);
    }

    return doctorIds
      .map((doctorId) => {
        const schedule = activeSchedules.find((s) => s.doctorId === doctorId)!;
        const quota = quotaByDoctor.get(doctorId)!;
        const booked = bookedByDoctor.get(doctorId) ?? 0;
        return {
          id: doctorId,
          fullName: schedule.doctor.fullName,
          specialization: schedule.doctor.specialization.name,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          quota,
          booked,
          remainingQuota: Math.max(0, quota - booked),
        };
      })
      .filter((d) => d.remainingQuota > 0)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  // --- Public listing (dipakai patient-portal/public-site cari dokter lintas klinik) ---
  // Sengaja pakai `select` eksplisit (bukan `include`) supaya field sensitif DoctorProfile
  // (NIK) TIDAK PERNAH ikut ke response publik ini — beda dari listDoctors() di atas yang
  // memang cuma buat staff (JwtAuthGuard, tenant sendiri).
  listPublicDoctors() {
    return this.prisma.doctorProfile.findMany({
      where: { isActive: true },
      select: {
        id: true,
        fullName: true,
        licenseNumber: true,
        tenantId: true,
        specialization: { select: { id: true, name: true, code: true } },
        clinic: { select: { id: true, name: true, address: true } },
        schedules: {
          select: {
            id: true,
            dayOfWeek: true,
            startTime: true,
            endTime: true,
            patientQuota: true,
            poli: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { fullName: 'asc' },
    });
  }

  // --- DoctorSchedule ---

  async listSchedules(tenantId: string, doctorId: string) {
    await this.assertDoctorBelongsToTenant(tenantId, doctorId);
    return this.prisma.doctorSchedule.findMany({
      where: { doctorId },
      include: { poli: true },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  }

  async createSchedule(tenantId: string, doctorId: string, dto: CreateDoctorScheduleDto) {
    await this.assertDoctorBelongsToTenant(tenantId, doctorId);
    await this.assertPoliBelongsToTenant(tenantId, dto.poliId);
    return this.prisma.doctorSchedule.create({
      data: { tenantId, doctorId, ...dto },
      include: { poli: true },
    });
  }

  async updateSchedule(tenantId: string, id: string, dto: UpdateDoctorScheduleDto) {
    await this.assertScheduleBelongsToTenant(tenantId, id);
    if (dto.poliId) {
      await this.assertPoliBelongsToTenant(tenantId, dto.poliId);
    }
    return this.prisma.doctorSchedule.update({ where: { id }, data: dto, include: { poli: true } });
  }

  async deleteSchedule(tenantId: string, id: string) {
    await this.assertScheduleBelongsToTenant(tenantId, id);
    await this.prisma.doctorSchedule.delete({ where: { id } });
  }

  private async assertSpecializationBelongsToTenant(tenantId: string, id: string) {
    const record = await this.prisma.specialization.findUnique({ where: { id } });
    if (!record || record.tenantId !== tenantId) throw new NotFoundException('Spesialisasi tidak ditemukan');
  }

  private async assertDoctorBelongsToTenant(tenantId: string, id: string) {
    const record = await this.prisma.doctorProfile.findUnique({ where: { id } });
    if (!record || record.tenantId !== tenantId) throw new NotFoundException('Dokter tidak ditemukan');
  }

  private async assertScheduleBelongsToTenant(tenantId: string, id: string) {
    const record = await this.prisma.doctorSchedule.findUnique({ where: { id } });
    if (!record || record.tenantId !== tenantId) throw new NotFoundException('Jadwal tidak ditemukan');
  }

  private async assertPoliBelongsToTenant(tenantId: string, id: string) {
    const record = await this.prisma.poli.findUnique({ where: { id } });
    if (!record || record.tenantId !== tenantId) throw new NotFoundException('Poli tidak ditemukan');
  }
}
