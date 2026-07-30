import { IsInt, IsString, Min, MinLength } from 'class-validator';

export class PrescriptionItemDto {
  @IsString()
  medicineId!: string;

  @IsString()
  @MinLength(1)
  dosage!: string; // mis. "3x1 sehari, sesudah makan"

  @IsInt()
  @Min(1)
  quantity!: number;
}
