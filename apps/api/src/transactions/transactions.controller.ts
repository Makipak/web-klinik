import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermission } from '../auth/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { CreateTariffDto } from './dto/create-tariff.dto';
import { UpdateTariffDto } from './dto/update-tariff.dto';
import { TransactionsService } from './transactions.service';

@Controller('consultation-types')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  // Terbuka buat staff manapun (bukan cuma tariffs:manage) — dipakai dropdown KonsultasiPage
  // buat dokter pilih jenis konsultasi, bukan cuma halaman Master Tarif.
  @UseGuards(JwtAuthGuard)
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.transactionsService.listConsultationTypes(user.tenantId!);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('tariffs:manage')
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTariffDto) {
    return this.transactionsService.createConsultationType(user.tenantId!, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('tariffs:manage')
  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateTariffDto) {
    return this.transactionsService.updateConsultationType(user.tenantId!, id, dto);
  }
}
