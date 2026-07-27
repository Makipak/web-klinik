import { IsEmail, IsOptional, IsString, Matches, MinLength } from 'class-validator';

/// Dibuat CLINIC_ADMIN (atau role manapun yang dikasih permission `staff:manage`) buat
/// tambah staf baru (dokter/farmasi-kasir/admin) di tenant-nya sendiri. Pola field mirip
/// RegisterClinicDto, tapi phone opsional (beda dari PIC klinik yang wajib) — CHECK
/// constraint `staff_must_have_credentials` cuma mewajibkan email+password untuk STAFF.
export class CreateStaffDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @Matches(/^\+?[0-9]{8,15}$/, { message: 'phone harus berupa nomor telepon yang valid' })
  phone?: string;

  @IsString()
  @MinLength(8, { message: 'password minimal 8 karakter' })
  password!: string;

  @IsString()
  roleId!: string;
}
