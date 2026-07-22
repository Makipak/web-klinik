import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class VisitsService {
  constructor(private readonly prisma: PrismaService) {}

  async createBooking(patientProfileId: string, dto: CreateBookingDto) {
    const doctor = await this.prisma.doctorProfile.findUnique({ where: { id: dto.doctorId } });
    if (!doctor || doctor.tenantId !== dto.tenantId) {
      throw new NotFoundException('Dokter tidak ditemukan di klinik ini');
    }
    if (!doctor.isActive) {
      throw new ConflictException('Dokter ini sedang tidak aktif');
    }

    return this.prisma.visit.create({
      data: {
        tenantId: dto.tenantId,
        patientProfileId,
        doctorId: dto.doctorId,
        paymentType: dto.paymentType,
        visitDate: new Date(dto.visitDate),
        status: 'scheduled',
      },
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
