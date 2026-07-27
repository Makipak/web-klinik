import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateClinicStatusDto } from './dto/update-clinic-status.dto';

@Injectable()
export class PlatformAdminService {
  constructor(private readonly prisma: PrismaService) {}

  /// Satu-satunya tempat di codebase yang sengaja query Clinic tanpa filter tenantId —
  /// PlatformAdminGuard sudah memastikan cuma actor PLATFORM_ADMIN yang bisa sampai sini.
  async listClinics() {
    const clinics = await this.prisma.clinic.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { staff: true, doctorProfiles: true } } },
    });

    return clinics.map((clinic) => ({
      id: clinic.id,
      name: clinic.name,
      slug: clinic.slug,
      address: clinic.address,
      status: clinic.status,
      createdAt: clinic.createdAt,
      staffCount: clinic._count.staff,
      doctorCount: clinic._count.doctorProfiles,
    }));
  }

  async updateClinicStatus(id: string, dto: UpdateClinicStatusDto) {
    const clinic = await this.prisma.clinic.findUnique({ where: { id } });
    if (!clinic) throw new NotFoundException('Klinik tidak ditemukan');

    const updated = await this.prisma.clinic.update({
      where: { id },
      data: { status: dto.status },
    });
    return { id: updated.id, name: updated.name, status: updated.status };
  }
}
