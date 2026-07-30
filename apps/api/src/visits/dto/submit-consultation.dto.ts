import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';
import { PrescriptionItemDto } from './prescription-item.dto';
import { VitalSignsDto } from './vital-signs.dto';

export class SubmitConsultationDto {
  // Jenis konsultasi (Master Tarif, ConsultationType) — opsional, kalau diisi jadi 1 baris
  // VisitTransaction (biaya konsultasi) yang ikut ditagih di Kasir bareng resep obat.
  @IsOptional()
  @IsString()
  consultationTypeId?: string;

  @IsOptional()
  @IsString()
  chiefComplaint?: string;

  @IsOptional()
  @IsString()
  diagnosis?: string;

  @IsOptional()
  @IsString()
  icd10Code?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => VitalSignsDto)
  vitalSigns?: VitalSignsDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PrescriptionItemDto)
  items?: PrescriptionItemDto[];
}
