import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { CreateBookingDto } from './dto/create-booking.dto';
import { VisitsService } from './visits.service';

/// Booking pasien (technical design doc §4.1/§4.2) — semua endpoint di sini cuma buat
/// pasien yang sudah login (userType PATIENT, punya patientProfileId di JWT). Staff
/// (check-in, konsultasi, dsb) belum ada di sini — itu modul terpisah nanti.
@Controller('visits')
export class VisitsController {
  constructor(private readonly visitsService: VisitsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateBookingDto) {
    if (!user.patientProfileId) throw new ForbiddenException('Hanya pasien yang bisa membuat booking');
    return this.visitsService.createBooking(user.patientProfileId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  listMine(@CurrentUser() user: AuthenticatedUser) {
    if (!user.patientProfileId) throw new ForbiddenException('Hanya pasien yang bisa melihat booking sendiri');
    return this.visitsService.listMyVisits(user.patientProfileId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/cancel')
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    if (!user.patientProfileId) throw new ForbiddenException('Hanya pasien yang bisa membatalkan booking sendiri');
    return this.visitsService.cancelVisit(user.patientProfileId, id);
  }
}
