import { IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class UpdateDoctorScheduleDto {
  @IsOptional()
  @IsString()
  poliId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  dayOfWeek?: number;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: 'startTime harus format HH:mm' })
  startTime?: string;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: 'endTime harus format HH:mm' })
  endTime?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  patientQuota?: number;
}
