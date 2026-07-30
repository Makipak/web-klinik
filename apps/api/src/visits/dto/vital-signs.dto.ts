import { IsNumber, IsOptional, IsString } from 'class-validator';

export class VitalSignsDto {
  @IsOptional()
  @IsNumber()
  temperatureCelsius?: number;

  @IsOptional()
  @IsString()
  bloodPressure?: string; // "120/80"

  @IsOptional()
  @IsNumber()
  pulseBpm?: number;

  @IsOptional()
  @IsNumber()
  respiratoryRateBpm?: number;
}
