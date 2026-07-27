import { Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermission } from '../auth/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { DoctorsService } from './doctors.service';
import { CreateDoctorScheduleDto } from './dto/create-doctor-schedule.dto';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { UpdateDoctorScheduleDto } from './dto/update-doctor-schedule.dto';
import { UpdateDoctorDto } from './dto/update-doctor.dto';

@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.doctorsService.listDoctors(user.tenantId!);
  }

  /// Dokter yang jadwal praktik di poliId ini HARI INI dan kuotanya belum penuh — dipakai
  /// Registrasi Walk-In (clinic-console) supaya staf cuma pilih Poli, dokternya kefilter
  /// otomatis. Beda dari listSchedules di bawah (itu semua jadwal 1 dokter, bukan lintas
  /// dokter buat 1 poli hari ini).
  @UseGuards(JwtAuthGuard)
  @Get('available')
  listAvailable(@CurrentUser() user: AuthenticatedUser, @Query('poliId') poliId: string) {
    if (!user.tenantId) throw new ForbiddenException('Hanya staff klinik yang bisa mengakses ini');
    return this.doctorsService.listAvailableDoctors(user.tenantId, poliId);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('doctors:manage')
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateDoctorDto) {
    return this.doctorsService.createDoctor(user.tenantId!, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('doctors:manage')
  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateDoctorDto) {
    return this.doctorsService.updateDoctor(user.tenantId!, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/schedules')
  listSchedules(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.doctorsService.listSchedules(user.tenantId!, id);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('doctors:manage')
  @Post(':id/schedules')
  createSchedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: CreateDoctorScheduleDto,
  ) {
    return this.doctorsService.createSchedule(user.tenantId!, id, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('doctors:manage')
  @Patch('schedules/:scheduleId')
  updateSchedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('scheduleId') scheduleId: string,
    @Body() dto: UpdateDoctorScheduleDto,
  ) {
    return this.doctorsService.updateSchedule(user.tenantId!, scheduleId, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('doctors:manage')
  @Delete('schedules/:scheduleId')
  removeSchedule(@CurrentUser() user: AuthenticatedUser, @Param('scheduleId') scheduleId: string) {
    return this.doctorsService.deleteSchedule(user.tenantId!, scheduleId);
  }
}
