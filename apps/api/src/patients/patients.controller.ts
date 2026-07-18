import { Body, Controller, Post } from '@nestjs/common';
import { CreatePatientProfileDto } from './dto/create-patient-profile.dto';
import { PatientsService } from './patients.service';

@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  /// Publik, tanpa akun — identitas pasien untuk booking-tanpa-login (public-site)
  /// maupun registrasi walk-in (clinic-console). Tidak menerbitkan token/sesi apa pun.
  @Post('guest')
  createGuest(@Body() dto: CreatePatientProfileDto) {
    return this.patientsService.findOrCreateGuest(dto);
  }
}
