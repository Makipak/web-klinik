import { IsNumber, IsString, Min, MinLength } from 'class-validator';

export class CreateTariffDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsNumber()
  @Min(0)
  basePrice!: number;
}
