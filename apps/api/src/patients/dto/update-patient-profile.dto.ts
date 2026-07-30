import { IsDateString, IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

/// PATCH /patients/me — pasien ubah profil miliknya sendiri, termasuk email/No. HP (identitas
/// akun di User) SEKALIGUS fullName/dateOfBirth/gender/bloodType/address/nikSelfReported
/// (PatientProfile) — lihat patients.service.ts updateMyProfile() untuk pemisahan tabelnya.
/// SENGAJA TIDAK ADA `nik` (kolom staff-verified, cuma diisi staf lewat check-in, lihat
/// visits.service.ts updatePatientNik). Semua field opsional karena ini PATCH parsial.
export class UpdatePatientProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  /// Update ke User.phone (unique) — konflik dengan akun lain ditolak 409 di service.
  @IsOptional()
  @Matches(/^\+?[0-9]{8,15}$/, { message: 'phone harus berupa nomor telepon yang valid' })
  phone?: string;

  @IsOptional()
  @IsIn(BLOOD_TYPES, { message: 'Golongan darah harus salah satu dari A+/A-/B+/B-/AB+/AB-/O+/O-' })
  bloodType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;

  /// Klaim NIK dari pasien sendiri, BELUM diverifikasi staf — terpisah dari kolom `nik`
  /// (staff-verified) di PatientProfile, lihat komentar di schema.prisma.
  @IsOptional()
  @IsString()
  @Matches(/^\d{16}$/, { message: 'NIK harus 16 digit angka' })
  nikSelfReported?: string;
}
