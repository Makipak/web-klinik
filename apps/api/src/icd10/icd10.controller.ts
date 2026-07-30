import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Icd10Service } from './icd10.service';

/// Autocomplete kode ICD-10 buat form Konsultasi (KonsultasiPage.tsx) — katalog GLOBAL (lihat
/// seed.ts ICD10_CODES), tidak tenant-scoped, jadi cuma butuh JwtAuthGuard (staff mana pun boleh
/// cari, bukan cuma yang punya doctors:manage — read-only reference lookup).
@Controller('icd10')
export class Icd10Controller {
  constructor(private readonly icd10Service: Icd10Service) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  search(@Query('query') query: string) {
    return this.icd10Service.search(query ?? '');
  }
}
