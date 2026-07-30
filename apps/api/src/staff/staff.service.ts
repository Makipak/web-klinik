import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStaffDto } from './dto/create-staff.dto';

const PASSWORD_SALT_ROUNDS = 10;

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  async listStaff(tenantId: string) {
    const staff = await this.prisma.staffProfile.findMany({
      where: { tenantId },
      include: {
        user: { select: { email: true, phone: true, createdAt: true } },
        role: { select: { id: true, name: true, kind: true } },
      },
      orderBy: { fullName: 'asc' },
    });

    return staff.map((s) => ({
      id: s.id,
      fullName: s.fullName,
      email: s.user.email,
      phone: s.user.phone,
      isSuperAdminTenant: s.isSuperAdminTenant,
      role: s.role,
      createdAt: s.user.createdAt,
    }));
  }

  async createStaff(tenantId: string, dto: CreateStaffDto) {
    const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
    if (!role || role.tenantId !== tenantId) {
      throw new NotFoundException('Role tidak ditemukan di klinik ini');
    }

    const passwordHash = await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS);

    try {
      const user = await this.prisma.user.create({
        data: {
          email: dto.email,
          phone: dto.phone,
          passwordHash,
          userType: 'STAFF',
          staffProfile: {
            create: {
              tenantId,
              roleId: dto.roleId,
              fullName: dto.fullName,
              // Selalu false, apa pun Role yang dipilih (termasuk kalau namanya "CLINIC_ADMIN")
              // — bypass ini reserved buat CLINIC_ADMIN pendiri klinik dari POST /clinics/register.
              // Role itu sendiri sudah bawa permission-nya sendiri (lihat seed.ts), jadi staf baru
              // tetap dapat akses penuh kalau memang di-assign ke Role yang permission-nya lengkap.
              isSuperAdminTenant: false,
            },
          },
        },
        include: { staffProfile: { include: { role: true } } },
      });

      return {
        id: user.staffProfile!.id,
        fullName: user.staffProfile!.fullName,
        email: user.email,
        phone: user.phone,
        role: { id: user.staffProfile!.role.id, name: user.staffProfile!.role.name },
      };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const target = (err.meta?.target as string[] | undefined)?.join(', ') ?? 'data yang diisi';
        throw new ConflictException(`Akun dengan ${target} tersebut sudah terdaftar`);
      }
      throw err;
    }
  }
}
