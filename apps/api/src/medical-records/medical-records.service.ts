import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MedicalRecordsService {
  constructor(private readonly prisma: PrismaService) {}

  /// Cari pasien by NIK (persis) atau nama (mengandung, case-insensitive) → tampilkan rekam
  /// medisnya DI TENANT INI SAJA (MedicalRecord.tenantId, konsisten kebijakan RM tenant-scoped
  /// walau identitas pasien sendiri global — lihat catatan arsitektur di CLAUDE.md). NIK baru
  /// bisa dicari kalau sudah pernah diisi staf saat check-in/registrasi walk-in (lihat
  /// VisitsService.updatePatientNik) — pasien yang NIK-nya belum pernah diisi cuma bisa dicari
  /// lewat nama.
  async search(tenantId: string, query: string) {
    const q = query?.trim();
    if (!q || q.length < 2) return [];

    const records = await this.prisma.medicalRecord.findMany({
      where: {
        tenantId,
        patientProfile: {
          OR: [{ nik: q }, { fullName: { contains: q, mode: 'insensitive' } }],
        },
      },
      include: {
        patientProfile: { select: { fullName: true, nik: true } },
        visit: { select: { visitDate: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    if (records.length === 0) return [];

    // MedicalRecord.doctorId plain String (bukan relasi Prisma, pola sama seperti Visit.doctorId
    // di tabel lain) — join manual.
    const doctorIds = [...new Set(records.map((r) => r.doctorId))];
    const doctors = await this.prisma.doctorProfile.findMany({ where: { id: { in: doctorIds } } });
    const doctorById = new Map(doctors.map((d) => [d.id, d]));

    return records.map((r) => ({
      id: r.id,
      visitId: r.visitId,
      visitDate: r.visit.visitDate,
      patient: { fullName: r.patientProfile.fullName, nik: r.patientProfile.nik },
      doctor: doctorById.get(r.doctorId)?.fullName ?? null,
      chiefComplaint: r.chiefComplaint,
      diagnosis: r.diagnosis,
      icd10Code: r.icd10Code,
      vitalSigns: r.vitalSigns,
    }));
  }
}
