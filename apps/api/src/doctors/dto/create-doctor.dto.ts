import { IsString, MinLength } from 'class-validator';

export class CreateDoctorDto {
  @IsString()
  specializationId!: string;

  @IsString()
  @MinLength(5)
  nik!: string;

  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsString()
  @MinLength(2)
  licenseNumber!: string;
}
