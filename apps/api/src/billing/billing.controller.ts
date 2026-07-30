import { Controller, ForbiddenException, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { BillingService } from './billing.service';

/// Kasir & Billing — dipakai KasirPage. Sama pola guard dengan pharmacy.controller.ts: cukup
/// JwtAuthGuard + cek tenantId, TIDAK pakai @RequirePermission (role ADMIN/FARMASI_KASIR di seed
/// sengaja belum punya permission granular apa pun).
@Controller('invoices')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query('status') status?: string) {
    if (!user.tenantId) throw new ForbiddenException('Hanya staff klinik yang bisa mengakses tagihan');
    return this.billingService.listInvoices(user.tenantId, status);
  }

  // Dipakai patient-portal InvoicePage — pasien lihat invoice miliknya sendiri lintas klinik.
  @UseGuards(JwtAuthGuard)
  @Get('me')
  listMine(@CurrentUser() user: AuthenticatedUser) {
    if (!user.patientProfileId) throw new ForbiddenException('Hanya pasien yang bisa mengakses ini');
    return this.billingService.listInvoicesForPatient(user.patientProfileId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/pay')
  pay(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    if (!user.tenantId) throw new ForbiddenException('Hanya staff klinik yang bisa memproses pembayaran');
    return this.billingService.payInvoice(user.tenantId, id);
  }
}
