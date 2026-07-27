import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { CheckInVisitDto } from './dto/check-in-visit.dto';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateGuestVisitDto } from './dto/create-guest-visit.dto';
import { CreateWalkInVisitDto } from './dto/create-walkin-visit.dto';
import { VisitsService } from './visits.service';

/// Booking pasien (technical design doc §4.1/§4.2) — sebagian besar endpoint di sini buat
/// pasien yang sudah login (userType PATIENT, punya patientProfileId di JWT), kecuali
/// POST /guest (guest tanpa login, publik) dan endpoint staff (walkin, checkin-queue,
/// :id/checkin, doctor/summary, tenant/summary).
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

  /// Beda dari endpoint lain di controller ini — ini dipanggil staff (dokter), bukan pasien.
  /// Dipakai dashboard dokter di clinic-console.
  @UseGuards(JwtAuthGuard)
  @Get('doctor/summary')
  doctorSummary(@CurrentUser() user: AuthenticatedUser) {
    if (!user.tenantId || !user.staffProfileId) {
      throw new ForbiddenException('Hanya staff klinik yang bisa mengakses ringkasan ini');
    }
    return this.visitsService.getDoctorTodaySummary(user.staffProfileId, user.tenantId);
  }

  /// Ringkasan kunjungan hari ini SE-TENANT (bukan per-dokter seperti doctor/summary di atas)
  /// — dipakai dashboard staf Admin (registrasi/panggil antrean/check-in). Kebetulan pas juga
  /// buat kebutuhan "cek pasien ini bayar pakai apa" — breakdown by paymentType.
  @UseGuards(JwtAuthGuard)
  @Get('tenant/summary')
  tenantSummary(@CurrentUser() user: AuthenticatedUser) {
    if (!user.tenantId) {
      throw new ForbiddenException('Hanya staff klinik yang bisa mengakses ringkasan ini');
    }
    return this.visitsService.getTenantTodaySummary(user.tenantId);
  }

  /// Publik, tanpa auth — booking guest dari public-site /pasien (step 2 setelah
  /// POST /patients/guest). Lihat catatan keamanan di CreateGuestVisitDto.
  @Post('guest')
  createGuest(@Body() dto: CreateGuestVisitDto) {
    return this.visitsService.createGuestBooking(dto);
  }

  /// Registrasi Walk-In — staf bikinkan Visit buat pasien yang lagi fisik di klinik, LANGSUNG
  /// berstatus "ongoing" (BPJS/asuransi diverifikasi saat itu juga, bukan menyusul di menu
  /// Check-In terpisah).
  @UseGuards(JwtAuthGuard)
  @Post('walkin')
  createWalkIn(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateWalkInVisitDto) {
    if (!user.tenantId) {
      throw new ForbiddenException('Hanya staff klinik yang bisa mendaftarkan walk-in');
    }
    return this.visitsService.createWalkInVisit(user.tenantId, dto);
  }

  /// Antrean check-in hari ini (status masih "scheduled") — dipakai CheckInPage staf Admin.
  @UseGuards(JwtAuthGuard)
  @Get('checkin-queue')
  checkInQueue(@CurrentUser() user: AuthenticatedUser) {
    if (!user.tenantId) {
      throw new ForbiddenException('Hanya staff klinik yang bisa mengakses antrean check-in');
    }
    return this.visitsService.listCheckInQueue(user.tenantId);
  }

  /// Verifikasi BPJS/asuransi manual + tandai booking sebagai sudah check-in (status "ongoing").
  @UseGuards(JwtAuthGuard)
  @Patch(':id/checkin')
  checkIn(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: CheckInVisitDto) {
    if (!user.tenantId) {
      throw new ForbiddenException('Hanya staff klinik yang bisa memproses check-in');
    }
    return this.visitsService.checkInVisit(user.tenantId, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/cancel')
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    if (!user.patientProfileId) throw new ForbiddenException('Hanya pasien yang bisa membatalkan booking sendiri');
    return this.visitsService.cancelVisit(user.patientProfileId, id);
  }
}
