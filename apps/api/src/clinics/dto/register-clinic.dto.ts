import { IsEmail, IsString, Matches, MinLength } from 'class-validator';

/// Registrasi klinik baru self-service (B2B onboarding) — publik, tanpa auth.
/// Sengaja TIDAK mengumpulkan data BPJS/asuransi/poli/dokter/paket subscription
/// di titik ini (belum dimodelkan/belum ada infra billing) — lihat catatan scope
/// di SIM-Klinik-Technical-Design.md §4.4.
export class RegisterClinicDto {
  @IsString()
  @MinLength(2)
  clinicName!: string;

  @IsString()
  @MinLength(5)
  clinicAddress!: string;

  @IsString()
  @MinLength(2)
  picName!: string;

  @IsEmail()
  picEmail!: string;

  @Matches(/^\+?[0-9]{8,15}$/, { message: 'picPhone harus berupa nomor telepon yang valid' })
  picPhone!: string;

  @IsString()
  @MinLength(8, { message: 'password minimal 8 karakter' })
  password!: string;
}
