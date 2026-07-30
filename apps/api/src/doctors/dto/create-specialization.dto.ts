import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateSpecializationDto {
  // Opsional — kalau dikosongkan, di-generate otomatis (format "SP-001", "SP-002", dst,
  // urut per tenant). Tetap boleh diisi manual kalau klinik mau pakai kode kustom.
  @IsOptional()
  @IsString()
  @MinLength(2)
  code?: string;

  @IsString()
  @MinLength(2)
  name!: string;
}
