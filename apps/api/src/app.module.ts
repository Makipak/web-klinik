import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { BillingModule } from './billing/billing.module';
import { BlogModule } from './blog/blog.module';
import { ClinicsModule } from './clinics/clinics.module';
import { DoctorsModule } from './doctors/doctors.module';
import { Icd10Module } from './icd10/icd10.module';
import { MedicalRecordsModule } from './medical-records/medical-records.module';
import { PatientsModule } from './patients/patients.module';
import { PharmacyModule } from './pharmacy/pharmacy.module';
import { PlatformAdminModule } from './platform-admin/platform-admin.module';
import { PoliModule } from './poli/poli.module';
import { PrismaModule } from './prisma/prisma.module';
import { RbacModule } from './rbac/rbac.module';
import { StaffModule } from './staff/staff.module';
import { TransactionsModule } from './transactions/transactions.module';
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
    Icd10Module,
    MedicalRecordsModule,
    RbacModule,
    StaffModule,
    VisitsModule,
    PlatformAdminModule,
    PharmacyModule,
    TransactionsModule,
    BillingModule,
    BlogModule,
    // TODO: tambah feature modules di sini seiring pengembangan, misal: DashboardModule, SubscriptionModule
  ],
  controllers: [AppController],
})
export class AppModule {}
