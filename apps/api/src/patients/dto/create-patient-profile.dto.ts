import { IsDateString, IsOptional, IsString, Matches, MinLength } from 'class-validator';

/// Identitas pasien tanpa akun (guest booking / walk-in) — dipakai POST /patients/guest.
/// Sengaja TIDAK ada field NIK: NIK yang diisi sendiri via form publik tidak
/// terverifikasi, jadi hanya diisi staf saat check-in (lihat SIM-Klinik-Technical-Design.md §3.1/§4.1).
export class CreatePatientProfileDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @Matches(/^\+?[0-9]{8,15}$/, { message: 'phone harus berupa nomor telepon yang valid' })
  phone!: string;

  @IsDateString()
  dateOfBirth!: string;

  @IsOptional()
  @IsString()
  gender?: string;
}
