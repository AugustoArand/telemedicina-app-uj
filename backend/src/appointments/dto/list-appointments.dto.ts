import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { AppointmentStatus } from '../../common/enums';

export class ListAppointmentsDto {
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
  @IsOptional() @IsEnum(AppointmentStatus) status?: AppointmentStatus;
}
