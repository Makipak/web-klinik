import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }),
    PrismaModule,
    AuthModule,
    // TODO: tambah feature modules di sini seiring pengembangan, misal:
    // PatientsModule, VisitsModule, TransactionsModule,
    // PharmacyModule, BillingModule, DashboardModule, SubscriptionModule
  ],
  controllers: [AppController],
})
export class AppModule {}
