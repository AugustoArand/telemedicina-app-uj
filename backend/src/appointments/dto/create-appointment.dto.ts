import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { AppointmentModality, CareType } from '../../common/enums';

export class CreateAppointmentDto {
  @IsUUID() doctorId: string;
  @IsDateString() startsAt: string;
  @IsEnum(AppointmentModality) modality: AppointmentModality;
  /** Se omitido, usa a forma de atendimento do cadastro do paciente. */
  @IsOptional() @IsEnum(CareType) billing?: CareType;
  @IsOptional() @IsString() @MaxLength(500) reason?: string;
}
