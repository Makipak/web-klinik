import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermission } from '../auth/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { CreatePoliDto } from './dto/create-poli.dto';
import { PoliService } from './poli.service';

/// Poli belum punya module sendiri sebelumnya (0 endpoint) — dibikin minimal di sini
/// karena DoctorSchedule (lihat DoctorsModule) butuh daftar Poli buat dropdown-nya.
@Controller('poli')
export class PoliController {
  constructor(private readonly poliService: PoliService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.poliService.list(user.tenantId!);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('doctors:manage')
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreatePoliDto) {
    return this.poliService.create(user.tenantId!, dto);
  }
}
