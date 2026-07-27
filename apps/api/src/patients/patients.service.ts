import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePatientProfileDto } from './dto/create-patient-profile.dto';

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
      isNewPatient: true,
    };
  }
}
