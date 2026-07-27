import { ClinicStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateClinicStatusDto {
  @IsEnum(ClinicStatus)
  status!: ClinicStatus;
}
