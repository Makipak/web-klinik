import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, MinLength } from 'class-validator';
import { PaymentType } from '@prisma/client';

/// Booking guest dari public-site /pasien (step 2 setelah POST /patients/guest) — PUBLIK,
/// tanpa auth, karena pasien belum login. `patientProfileId` dipercaya langsung dari body
/// (bukan JWT) — celah yang sama seperti POST /patients/guest sendiri (siapa pun yang tahu
/// ID ini bisa pura-pura jadi pasien itu untuk booking, bukan cuma untuk baca data). Ini
/// gap yang sudah didokumentasikan & disengaja untuk MVP (lihat CLAUDE.md soal OTP WhatsApp
/// yang belum ada), BUKAN celah baru dari endpoint ini — mitigasi satu-satunya sampai OTP ada
/// adalah VisitsService.createGuestBooking menolak kalau PatientProfile itu ternyata sudah
/// punya akun (passwordHash terisi), supaya minimal tidak bisa dipakai membajak booking akun
/// yang sudah diklaim orang.
export class CreateGuestVisitDto {
  @IsString()
  tenantId!: string;

  @IsString()
  patientProfileId!: string;

  @IsString()
  doctorId!: string;

  @IsDateString()
  visitDate!: string;

  @IsEnum(PaymentType)
  paymentType!: PaymentType;

  /// Sama seperti CreateBookingDto — opsional, tetap dicek ulang staf terhadap kartu fisik
  /// saat check-in.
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
