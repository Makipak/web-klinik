import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, StaffRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterClinicDto } from './dto/register-clinic.dto';
import { UpdateClinicDto } from './dto/update-clinic.dto';

const PASSWORD_SALT_ROUNDS = 10;

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const suffix = Date.now().toString(36).slice(-4);
  return `${base}-${suffix}`;
}

@Injectable()
export class ClinicsService {
  constructor(private readonly prisma: PrismaService) {}

  async register(dto: RegisterClinicDto) {
    const existingEmail = await this.prisma.user.findUnique({ where: { email: dto.picEmail } });
    if (existingEmail) throw new ConflictException('Email tersebut sudah terdaftar');
    const existingPhone = await this.prisma.user.findUnique({ where: { phone: dto.picPhone } });
    if (existingPhone) throw new ConflictException('Nomor HP tersebut sudah terdaftar');

    const passwordHash = await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS);
    const slug = slugify(dto.clinicName);

    try {
      const clinic = await this.prisma.clinic.create({
        data: {
          name: dto.clinicName,
          address: dto.clinicAddress,
          slug,
          staff: {
            create: {
              role: StaffRole.CLINIC_ADMIN,
              fullName: dto.picName,
              user: {
                create: {
                  email: dto.picEmail,
                  phone: dto.picPhone,
                  passwordHash,
                  userType: 'STAFF',
                },
              },
            },
          },
        },
        include: { staff: { include: { user: true } } },
      });

      return {
        clinicId: clinic.id,
        clinicSlug: clinic.slug,
        staffUserId: clinic.staff[0].user.id,
      };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const target = (err.meta?.target as string[] | undefined)?.join(', ') ?? 'data yang diisi';
        throw new ConflictException(`Klinik atau akun dengan ${target} tersebut sudah terdaftar`);
      }
      throw err;
    }
  }

  async getMyClinic(tenantId: string, userId: string) {
    const clinic = await this.prisma.clinic.findUnique({ where: { id: tenantId } });
    if (!clinic) throw new NotFoundException('Klinik tidak ditemukan');

    const staffProfile = await this.prisma.staffProfile.findUnique({
      where: { userId },
      include: { user: { select: { email: true } } },
    });

    return {
      clinic: {
        id: clinic.id,
        name: clinic.name,
        slug: clinic.slug,
        address: clinic.address,
      },
      myProfile: {
        fullName: staffProfile?.fullName ?? null,
        email: staffProfile?.user.email ?? null,
        role: staffProfile?.role ?? null,
      },
    };
  }

  async updateMyClinic(tenantId: string, dto: UpdateClinicDto) {
    const clinic = await this.prisma.clinic.update({
      where: { id: tenantId },
      data: dto,
    });
    return { id: clinic.id, name: clinic.name, slug: clinic.slug, address: clinic.address };
  }
}
