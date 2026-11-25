import {
  IsDateString, IsEmail, IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, Length, Matches, MinLength, ValidateIf,
} from 'class-validator';
import { CareType } from '../../common/enums';

export class RegisterDto {
  @IsString() @MinLength(3) name: string;
  @IsEmail({}, { message: 'E-mail inválido' }) email: string;
  @IsString() @MinLength(6, { message: 'A senha deve ter ao menos 6 caracteres' }) password: string;
  @Matches(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/, { message: 'CPF inválido' }) cpf: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsDateString() birthDate?: string;

  @IsIn(['PATIENT', 'DOCTOR']) role: 'PATIENT' | 'DOCTOR';

  // Paciente: convênio ou avulso
  @ValidateIf((o) => o.role === 'PATIENT') @IsEnum(CareType) careType?: CareType;
  @ValidateIf((o) => o.role === 'PATIENT' && o.careType === CareType.CONVENIO)
  @IsUUID('all', { message: 'Selecione um convênio' })
  insurancePlanId?: string;
  @ValidateIf((o) => o.role === 'PATIENT' && o.careType === CareType.CONVENIO)
  @IsNotEmpty({ message: 'Informe o número da carteirinha' })
  insuranceCardNumber?: string;

  // Médico
  @ValidateIf((o) => o.role === 'DOCTOR') @IsNotEmpty({ message: 'Informe o CRM' }) crm?: string;
  @ValidateIf((o) => o.role === 'DOCTOR') @Length(2, 2) crmUf?: string;
  @ValidateIf((o) => o.role === 'DOCTOR') @IsNotEmpty({ message: 'Informe a especialidade' }) specialty?: string;
  @ValidateIf((o) => o.role === 'DOCTOR')
  @Matches(/^\d{6}$/, { message: 'O PIN de assinatura deve ter 6 dígitos' })
  signaturePin?: string;
}
