import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PlatformAdminGuard } from '../auth/guards/platform-admin.guard';
import { UpdateClinicStatusDto } from './dto/update-clinic-status.dto';
import { PlatformAdminService } from './platform-admin.service';

/// Endpoint lintas-tenant khusus actor PLATFORM_ADMIN (tim internal SIM-Klinik) —
/// lihat technical design doc §8 poin 7. Terpisah dari ClinicsController (tenant-scoped,
/// staff-only) supaya jelas beda otorisasinya.
@Controller('platform-admin')
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
export class PlatformAdminController {
  constructor(private readonly platformAdminService: PlatformAdminService) {}

  @Get('clinics')
  listClinics() {
    return this.platformAdminService.listClinics();
  }

  @Patch('clinics/:id/status')
  updateClinicStatus(@Param('id') id: string, @Body() dto: UpdateClinicStatusDto) {
    return this.platformAdminService.updateClinicStatus(id, dto);
  }
}
