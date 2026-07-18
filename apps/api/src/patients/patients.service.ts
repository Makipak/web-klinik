import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePatientProfileDto } from './dto/create-patient-profile.dto';

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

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
