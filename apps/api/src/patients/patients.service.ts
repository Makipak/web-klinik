import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePatientProfileDto } from './dto/create-patient-profile.dto';
import { UpdatePatientProfileDto } from './dto/update-patient-profile.dto';

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  /// Dipakai Registrasi Walk-In (clinic-console) — begitu staf ngetik nomor HP, cek apa
  /// pasien ini sudah pernah ada, biar nomor BPJS/polis asuransi kunjungan terakhirnya bisa
  /// di-pre-fill (jangan sampai staf ketik ulang tiap kunjungan, sama alasannya dengan
  /// pre-fill di CheckInPage). Read-only, TIDAK bikin identitas baru kalau belum ada (beda
  /// dari findOrCreateGuest) — biar tidak prematur bikin PatientProfile sebelum staf submit
  /// form beneran. Claim tetap tenant-scoped (konsisten kebijakan RM/staff, walau identitas
  /// pasien sendiri global).
  async lookupByPhone(tenantId: string, phone: string) {
    const user = await this.prisma.user.findUnique({ where: { phone }, include: { patientProfile: true } });
    if (!user || !user.patientProfile) return null;

    const patientProfileId = user.patientProfile.id;
    const [lastBpjs, lastInsurance] = await Promise.all([
      this.prisma.bpjsClaim.findFirst({
        where: { visit: { tenantId, patientProfileId } },
        orderBy: { visit: { visitDate: 'desc' } },
      }),
      this.prisma.insuranceClaim.findFirst({
        where: { visit: { tenantId, patientProfileId } },
        orderBy: { visit: { visitDate: 'desc' } },
      }),
    ]);

    return {
      patientProfileId,
      fullName: user.patientProfile.fullName,
      dateOfBirth: user.patientProfile.dateOfBirth,
      nik: user.patientProfile.nik,
      patientNumber: user.patientProfile.patientNumber,
      lastBpjsCardNumber: lastBpjs?.bpjsCardNumber ?? null,
      lastInsurance: lastInsurance
        ? { provider: lastInsurance.insuranceProvider, policyNumber: lastInsurance.policyNumber }
        : null,
    };
  }

  async findOrCreateGuest(dto: CreatePatientProfileDto) {
    const existing = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
      include: { patientProfile: true },
    });

    if (existing) {
      if (existing.userType !== 'PATIENT' || !existing.patientProfile) {
        throw new ConflictException('Nomor HP tersebut sudah terdaftar');
      }
      // Identitas yang sudah ada TIDAK diubah oleh request tanpa otentikasi ini —
      // mencegah orang lain menimpa data pasien lama hanya bermodal tahu nomornya.
      return {
        userId: existing.id,
        patientProfileId: existing.patientProfile.id,
        patientNumber: existing.patientProfile.patientNumber,
        isNewPatient: false,
      };
    }

    const user = await this.prisma.user.create({
      data: {
        phone: dto.phone,
        userType: 'PATIENT',
        patientProfile: {
          create: {
            fullName: dto.fullName,
            dateOfBirth: new Date(dto.dateOfBirth),
            gender: dto.gender,
          },
        },
      },
      include: { patientProfile: true },
    });

    return {
      userId: user.id,
      patientProfileId: user.patientProfile!.id,
      patientNumber: user.patientProfile!.patientNumber,
      isNewPatient: true,
    };
  }

  /// GET /patients/me — dipanggil patient-portal ProfilPage. `nik` di sini adalah versi
  /// staff-verified (lihat visits.service.ts updatePatientNik), `nikSelfReported` klaim pasien
  /// sendiri yang belum diverifikasi — FE menampilkan keduanya secara terpisah.
  async getMyProfile(patientProfileId: string) {
    const profile = await this.prisma.patientProfile.findUnique({
      where: { id: patientProfileId },
      include: { user: { select: { email: true, phone: true } } },
    });
    if (!profile) throw new NotFoundException('Profil pasien tidak ditemukan');

    return {
      id: profile.id,
      fullName: profile.fullName,
      dateOfBirth: profile.dateOfBirth,
      gender: profile.gender,
      email: profile.user.email,
      phone: profile.user.phone,
      nik: profile.nik,
      nikSelfReported: profile.nikSelfReported,
      bloodType: profile.bloodType,
      address: profile.address,
      patientNumber: profile.patientNumber,
    };
  }

  /// PATCH /patients/me — pasien ubah profil miliknya sendiri, termasuk email/phone (di tabel
  /// User, bukan PatientProfile — makanya butuh userId, bukan cuma patientProfileId). Kedua
  /// update dijalankan dalam $transaction supaya atomic. `nik` (staff-verified) SENGAJA tidak
  /// ada di DTO ini sama sekali — lihat UpdatePatientProfileDto.
  async updateMyProfile(patientProfileId: string, userId: string, dto: UpdatePatientProfileDto) {
    const { fullName, dateOfBirth, gender, email, phone, bloodType, address, nikSelfReported } = dto;

    try {
      const [user, profile] = await this.prisma.$transaction([
        this.prisma.user.update({
          where: { id: userId },
          data: {
            ...(email !== undefined && { email }),
            ...(phone !== undefined && { phone }),
          },
        }),
        this.prisma.patientProfile.update({
          where: { id: patientProfileId },
          data: {
            ...(fullName !== undefined && { fullName }),
            ...(dateOfBirth !== undefined && { dateOfBirth: new Date(dateOfBirth) }),
            ...(gender !== undefined && { gender }),
            ...(bloodType !== undefined && { bloodType }),
            ...(address !== undefined && { address }),
            ...(nikSelfReported !== undefined && { nikSelfReported }),
          },
        }),
      ]);

      return {
        fullName: profile.fullName,
        dateOfBirth: profile.dateOfBirth,
        gender: profile.gender,
        email: user.email,
        phone: user.phone,
        bloodType: profile.bloodType,
        address: profile.address,
        nikSelfReported: profile.nikSelfReported,
        patientNumber: profile.patientNumber,
      };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Email atau No. HP tersebut sudah dipakai akun lain');
      }
      throw err;
    }
  }
}
