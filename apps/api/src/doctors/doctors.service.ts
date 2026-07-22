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
    try {
      return await this.prisma.specialization.create({ data: { tenantId, ...dto } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Kode spesialisasi tersebut sudah dipakai');
      }
      throw err;
    }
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
      include: { specialization: true },
      orderBy: { fullName: 'asc' },
    });
  }

  async createDoctor(tenantId: string, dto: CreateDoctorDto) {
    await this.assertSpecializationBelongsToTenant(tenantId, dto.specializationId);
    try {
      return await this.prisma.doctorProfile.create({
        data: { tenantId, ...dto },
        include: { specialization: true },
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
    return this.prisma.doctorProfile.update({ where: { id }, data: dto, include: { specialization: true } });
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
