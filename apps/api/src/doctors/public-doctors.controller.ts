import { Controller, Get } from '@nestjs/common';
import { DoctorsService } from './doctors.service';

/// Publik, tanpa auth, lintas tenant — dipakai patient-portal/public-site buat cari dokter
/// (booking poli-first, technical design doc §4.1). Terpisah dari DoctorsController (yang
/// tenant-scoped, khusus staff via JwtAuthGuard) supaya jelas bedanya di routing.
@Controller('public/doctors')
export class PublicDoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Get()
  list() {
    return this.doctorsService.listPublicDoctors();
  }
}
