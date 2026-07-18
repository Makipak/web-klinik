import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { ClinicsModule } from './clinics/clinics.module';
import { PatientsModule } from './patients/patients.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }),
    PrismaModule,
    AuthModule,
    PatientsModule,
    ClinicsModule,
    // TODO: tambah feature modules di sini seiring pengembangan, misal:
    // VisitsModule, TransactionsModule,
    // PharmacyModule, BillingModule, DashboardModule, SubscriptionModule
  ],
  controllers: [AppController],
})
export class AppModule {}
