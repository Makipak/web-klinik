import { IsNumber, IsOptional, IsString, Matches, MinLength } from 'class-validator';

/// Field BPJS/asuransi cuma diwajibkan secara kondisional di VisitsService.checkInVisit
/// (tergantung Visit.paymentType yang sudah terkunci sejak booking) — bukan di sini, karena
/// class-validator tidak tahu paymentType Visit yang mana yang sedang di-check-in.
export class CheckInVisitDto {
  /// Opsional (bukan wajib) — staf isi sambil cocokkan KTP fisik pasien, tapi kadang pasien
  /// lupa bawa KTP; jangan sampai itu ngeblok check-in-nya, NIK bisa menyusul lain waktu.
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
