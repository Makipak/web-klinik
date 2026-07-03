import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

// PrismaService jadi single source koneksi DB untuk seluruh app.
// Untuk RLS multi-tenant: set `app.tenant_id` per-request lewat middleware/interceptor
// yang memanggil `SET app.tenant_id = '<tenantId>'` di awal tiap transaction,
// supaya policy RLS di database bisa filter otomatis. Lihat catatan di schema.prisma.
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
