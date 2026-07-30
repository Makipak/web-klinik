import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateDoctorDto {
  @IsOptional()
  @IsString()
  specializationId?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  licenseNumber?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  // Kaitkan/lepaskan akun login (StaffProfile) ke dokter ini. String kosong '' = lepaskan.
  @IsOptional()
  @IsString()
  staffProfileId?: string;
}
