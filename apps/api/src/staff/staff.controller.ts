import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermission } from '../auth/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { CreateStaffDto } from './dto/create-staff.dto';
import { StaffService } from './staff.service';

/// "Kelola Staff" — provisioning akun staf (dokter, farmasi/kasir, admin) di clinic-console,
/// menggantikan seed manual (lihat catatan di prisma/seed.ts). Digerbang permission
/// `staff:manage`, bukan cuma isSuperAdminTenant, biar CLINIC_ADMIN bisa mendelegasikan
/// lewat Master Role kalau mau.
@Controller('staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('staff:manage')
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.staffService.listStaff(user.tenantId!);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('staff:manage')
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateStaffDto) {
    return this.staffService.createStaff(user.tenantId!, dto);
  }
}
