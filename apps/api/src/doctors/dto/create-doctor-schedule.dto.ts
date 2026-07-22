import { IsInt, IsString, Matches, Max, Min } from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateDoctorScheduleDto {
  @IsString()
  poliId!: string;

  @IsInt()
  @Min(1)
  @Max(7)
  dayOfWeek!: number; // 1=Senin ... 7=Minggu

  @Matches(TIME_PATTERN, { message: 'startTime harus format HH:mm' })
  startTime!: string;

  @Matches(TIME_PATTERN, { message: 'endTime harus format HH:mm' })
  endTime!: string;

  @IsInt()
  @Min(1)
  patientQuota!: number;
}
