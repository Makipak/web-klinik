import { IsEnum, IsNumber, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { PaymentType } from '@prisma/client';

/// Beda dari CreateBookingDto — itu pasien bikin booking sendiri (patientProfileId dari JWT,
/// visitDate dipilih sendiri). Di sini STAF yang bikinkan Visit buat pasien walk-in yang lagi
/// fisik ada di klinik: patientProfileId dikirim eksplisit (hasil POST /patients/guest
/// sebelumnya), visitDate selalu "sekarang" (server-side, bukan input staf).
///
/// Field BPJS/asuransi di bawah SENGAJA langsung diminta di sini (bukan menyusul lewat
/// PATCH /:id/checkin seperti booking online) — pasien walk-in kan fisiknya sudah ada di depan
/// staf saat registrasi, jadi kartu BPJS/polis bisa langsung dicocokkan & diverifikasi saat itu
/// juga, Visit langsung lahir berstatus "ongoing" (sudah check-in), tidak pernah mampir ke
/// antrean Check-In. Menu Check-In jadi khusus buat booking online yang baru datang fisiknya
/// belakangan. Wajib-tidaknya tergantung `paymentType` — divalidasi di VisitsService, sama
/// persis pola CheckInVisitDto.
export class CreateWalkInVisitDto {
  @IsString()
  patientProfileId!: string;

  @IsString()
  doctorId!: string;

  @IsEnum(PaymentType)
  paymentType!: PaymentType;

  /// Opsional — sama alasannya seperti CheckInVisitDto.nik, jangan sampai ngeblok registrasi
  /// kalau pasien kebetulan lupa bawa KTP.
  @IsOptional()
  @IsString()
  @Matches(/^\d{16}$/, { message: 'NIK harus 16 digit angka' })
  nik?: string;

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
