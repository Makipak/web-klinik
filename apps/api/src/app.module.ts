import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }),
    PrismaModule,
    // TODO: tambah feature modules di sini seiring pengembangan, misal:
    // AuthModule, PatientsModule, VisitsModule, TransactionsModule,
    // PharmacyModule, BillingModule, DashboardModule, SubscriptionModule
  ],
  controllers: [AppController],
})
export class AppModule {}
