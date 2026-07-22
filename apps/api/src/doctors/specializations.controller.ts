import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermission } from '../auth/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { DoctorsService } from './doctors.service';
import { CreateSpecializationDto } from './dto/create-specialization.dto';
import { UpdateSpecializationDto } from './dto/update-specialization.dto';

@Controller('specializations')
export class SpecializationsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.doctorsService.listSpecializations(user.tenantId!);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('doctors:manage')
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateSpecializationDto) {
    return this.doctorsService.createSpecialization(user.tenantId!, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('doctors:manage')
  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateSpecializationDto) {
    return this.doctorsService.updateSpecialization(user.tenantId!, id, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('doctors:manage')
  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.doctorsService.deleteSpecialization(user.tenantId!, id);
  }
}
