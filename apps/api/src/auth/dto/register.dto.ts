import { IsDateString, IsEmail, IsString, Matches, MinLength } from 'class-validator';

/// Registrasi self-serve saat ini hanya untuk pasien (identitas global — lihat schema.prisma).
/// Akun staff dibuat oleh ClinicAdmin, bukan lewat endpoint publik ini.
export class RegisterDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsEmail()
  email!: string;

  @Matches(/^\+?[0-9]{8,15}$/, { message: 'phone harus berupa nomor telepon yang valid' })
  phone!: string;

  @IsDateString()
  dateOfBirth!: string;

  @IsString()
  @MinLength(8, { message: 'password minimal 8 karakter' })
  password!: string;
}
