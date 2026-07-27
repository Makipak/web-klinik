import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { ClinicsModule } from './clinics/clinics.module';
import { DoctorsModule } from './doctors/doctors.module';
import { MedicalRecordsModule } from './medical-records/medical-records.module';
import { PatientsModule } from './patients/patients.module';
import { PlatformAdminModule } from './platform-admin/platform-admin.module';
import { PoliModule } from './poli/poli.module';
import { PrismaModule } from './prisma/prisma.module';
import { RbacModule } from './rbac/rbac.module';
import { StaffModule } from './staff/staff.module';
import { VisitsModule } from './visits/visits.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }),
    PrismaModule,
    AuthModule,
    PatientsModule,
    ClinicsModule,
    PoliModule,
    DoctorsModule,
    MedicalRecordsModule,
    RbacModule,
    StaffModule,
    VisitsModule,
    PlatformAdminModule,
    // TODO: tambah feature modules di sini seiring pengembangan, misal:
    // TransactionsModule,
    // PharmacyModule, BillingModule, DashboardModule, SubscriptionModule
  ],
  controllers: [AppController],
})
export class AppModule {}
