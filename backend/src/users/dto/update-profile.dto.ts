import { IsArray, IsDateString, IsEnum, IsNumber, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';
import { CareType } from '../../common/enums';

export class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(3) name?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsDateString() birthDate?: string;

  // Paciente
  @IsOptional() @IsEnum(CareType) careType?: CareType;
  @IsOptional() @IsUUID() insurancePlanId?: string;
  @IsOptional() @IsString() insuranceCardNumber?: string;
  @IsOptional() @IsString() bloodType?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) allergies?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) chronicConditions?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) currentMedications?: string[];

  // Médico
  @IsOptional() @IsString() bio?: string;
  @IsOptional() @IsNumber() consultationPrice?: number;
}
