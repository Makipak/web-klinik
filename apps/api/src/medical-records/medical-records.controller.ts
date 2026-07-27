import { Controller, ForbiddenException, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { MedicalRecordsService } from './medical-records.service';

/// Dipakai RekamMedisPage (clinic-console) — cari pasien by NIK/nama, lihat riwayat rekam
/// medisnya di klinik ini. Belum ada endpoint create/update di sini — modul Konsultasi
/// (tempat dokter nulis diagnosis dsb) belum dibangun, jadi hasil pencarian ini akan sepi
/// data sampai itu ada.
@Controller('medical-records')
export class MedicalRecordsController {
  constructor(private readonly medicalRecordsService: MedicalRecordsService) {}

  @UseGuards(JwtAuthGuard)
  @Get('search')
  search(@CurrentUser() user: AuthenticatedUser, @Query('query') query: string) {
    if (!user.tenantId) throw new ForbiddenException('Hanya staff klinik yang bisa mengakses ini');
    return this.medicalRecordsService.search(user.tenantId, query);
  }
}
