import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { StaffRole } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { ClinicsService } from './clinics.service';
import { RegisterClinicDto } from './dto/register-clinic.dto';
import { UpdateClinicDto } from './dto/update-clinic.dto';

@Controller('clinics')
export class ClinicsController {
  constructor(private readonly clinicsService: ClinicsService) {}

  /// Publik, tanpa auth — pendaftaran klinik baru (B2B self-service dari public-site).
  @Post('register')
  register(@Body() dto: RegisterClinicDto) {
    return this.clinicsService.register(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  getMyClinic(@CurrentUser() user: AuthenticatedUser) {
    return this.clinicsService.getMyClinic(user.tenantId!, user.userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(StaffRole.CLINIC_ADMIN)
  @Patch('me')
  updateMyClinic(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateClinicDto) {
    return this.clinicsService.updateMyClinic(user.tenantId!, dto);
  }
}
