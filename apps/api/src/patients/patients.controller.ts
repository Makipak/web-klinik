import { Body, Controller, ForbiddenException, Get, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { CreatePatientProfileDto } from './dto/create-patient-profile.dto';
import { UpdatePatientProfileDto } from './dto/update-patient-profile.dto';
import { PatientsService } from './patients.service';

@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  /// Staf saja — cek pasien-by-nomor-HP buat pre-fill Registrasi Walk-In (nama, riwayat
  /// BPJS/asuransi). Beda dari POST /guest di bawah: read-only, tidak bikin identitas baru.
  @UseGuards(JwtAuthGuard)
  @Get('lookup')
  lookup(@CurrentUser() user: AuthenticatedUser, @Query('phone') phone: string) {
    if (!user.tenantId) throw new ForbiddenException('Hanya staff klinik yang bisa mengakses ini');
    return this.patientsService.lookupByPhone(user.tenantId, phone);
  }

  /// Publik, tanpa akun — identitas pasien untuk booking-tanpa-login (public-site)
  /// maupun registrasi walk-in (clinic-console). Tidak menerbitkan token/sesi apa pun.
  @Post('guest')
  createGuest(@Body() dto: CreatePatientProfileDto) {
    return this.patientsService.findOrCreateGuest(dto);
  }

  /// Pasien lihat profil sendiri (patient-portal ProfilPage) — semua field, termasuk `nik`
  /// (staff-verified, read-only di FE) berdampingan dengan `nikSelfReported` (bisa diedit).
  @UseGuards(JwtAuthGuard)
  @Get('me')
  getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    if (!user.patientProfileId) throw new ForbiddenException('Hanya pasien yang bisa mengakses profil sendiri');
    return this.patientsService.getMyProfile(user.patientProfileId);
  }

  /// Pasien ubah profil sendiri — SEMUA field bisa diedit lewat sini (fullName, dateOfBirth,
  /// gender, email, phone, bloodType, address, nikSelfReported), KECUALI `nik` yang tetap
  /// staff-verified-only (lihat UpdatePatientProfileDto).
  @UseGuards(JwtAuthGuard)
  @Patch('me')
  updateMyProfile(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdatePatientProfileDto) {
    if (!user.patientProfileId) throw new ForbiddenException('Hanya pasien yang bisa mengubah profil sendiri');
    return this.patientsService.updateMyProfile(user.patientProfileId, user.userId, dto);
  }
}
