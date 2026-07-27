import { Body, Controller, ForbiddenException, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { CreatePatientProfileDto } from './dto/create-patient-profile.dto';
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
}
