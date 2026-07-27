import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, MinLength } from 'class-validator';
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

  /// Semua field di bawah OPSIONAL — pasien boleh isi sekarang biar staf tinggal konfirmasi
  /// pas check-in (bukan ngetik dari nol), atau boleh dilewati & tetap diisi staf nanti seperti
  /// biasa. Nomor kartu BPJS/asuransi ini TETAP wajib dicek ulang staf terhadap kartu fisik
  /// saat check-in (lihat VisitsService.checkInVisit) — bukan langsung dipercaya begitu saja
  /// cuma karena pasien yang isi sendiri.
  @IsOptional()
  @IsString()
  @MinLength(5)
  bpjsCardNumber?: string;

  @IsOptional()
  @IsString()
  sepNumber?: string;

  @IsOptional()
  @IsString()
  referralNumber?: string;

  @IsOptional()
  @IsString()
  insuranceProvider?: string;

  @IsOptional()
  @IsString()
  policyNumber?: string;

  @IsOptional()
  @IsNumber()
  coverageLimit?: number;
}
