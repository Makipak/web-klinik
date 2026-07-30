import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { AddStockDto } from './dto/add-stock.dto';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { PharmacyService } from './pharmacy.service';

/// Data obat + dispensing resep (BRD §4.4) — dipakai FarmasiPage (stok+dispense) DAN
/// KonsultasiPage (dropdown pilih obat saat dokter nulis resep). Semua endpoint di sini
/// "operational staff job function", pola sama visits.service.ts checkin/walkin: guard cukup
/// `if (!user.tenantId)`, TIDAK pakai @RequirePermission — role DOCTOR/NURSE di seed sengaja
/// belum punya permission apa pun (lihat prisma/seed.ts), PermissionsGuard cuma dipakai
/// endpoint admin-config (clinics:update/staff:manage/roles:manage/doctors:manage).
@Controller('pharmacy')
export class PharmacyController {
  constructor(private readonly pharmacyService: PharmacyService) {}

  @UseGuards(JwtAuthGuard)
  @Get('medicines')
  listMedicines(@CurrentUser() user: AuthenticatedUser) {
    if (!user.tenantId) throw new ForbiddenException('Hanya staff klinik yang bisa mengakses data obat');
    return this.pharmacyService.listMedicines(user.tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('medicines')
  createMedicine(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateMedicineDto) {
    if (!user.tenantId) throw new ForbiddenException('Hanya staff klinik yang bisa menambah obat');
    return this.pharmacyService.createMedicine(user.tenantId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('medicines/:id/add-stock')
  addStock(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: AddStockDto) {
    if (!user.tenantId) throw new ForbiddenException('Hanya staff klinik yang bisa menambah stok');
    return this.pharmacyService.addStock(user.tenantId, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('prescriptions/pending')
  listPending(@CurrentUser() user: AuthenticatedUser) {
    if (!user.tenantId) throw new ForbiddenException('Hanya staff klinik yang bisa mengakses resep');
    return this.pharmacyService.listPendingItems(user.tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('prescription-items/:id/dispense')
  dispense(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    if (!user.tenantId) throw new ForbiddenException('Hanya staff klinik yang bisa dispense resep');
    return this.pharmacyService.dispenseItem(user.tenantId, id);
  }
}
