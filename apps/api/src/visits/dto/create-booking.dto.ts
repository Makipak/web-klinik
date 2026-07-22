import { IsDateString, IsEnum, IsString } from 'class-validator';
import { PaymentType } from '@prisma/client';

export class CreateBookingDto {
  @IsString()
  tenantId!: string;

  @IsString()
  doctorId!: string;

  @IsDateString()
  visitDate!: string;

  @IsEnum(PaymentType)
  paymentType!: PaymentType;
}
