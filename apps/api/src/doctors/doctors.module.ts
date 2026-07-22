import { Module } from '@nestjs/common';
import { DoctorsController } from './doctors.controller';
import { DoctorsService } from './doctors.service';
import { PublicDoctorsController } from './public-doctors.controller';
import { SpecializationsController } from './specializations.controller';

@Module({
  controllers: [SpecializationsController, DoctorsController, PublicDoctorsController],
  providers: [DoctorsService],
})
export class DoctorsModule {}
