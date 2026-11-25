import {
  ArrayNotEmpty, IsArray, IsEnum, IsInt, IsObject, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min,
} from 'class-validator';
import { DocumentStatus, DocumentType } from '../../common/enums';

export class ListDocumentsDto {
  @IsOptional() @IsEnum(DocumentType) type?: DocumentType;
  @IsOptional() @IsEnum(DocumentStatus) status?: DocumentStatus;
  @IsOptional() @IsUUID() patientId?: string;
}

export class CreateDocumentDto {
  @IsUUID() patientId: string;
  @IsEnum(DocumentType) type: DocumentType;
  @IsOptional() @IsString() @MaxLength(120) title?: string;
  @IsObject() content: Record<string, any>;
  @IsOptional() @IsUUID() appointmentId?: string;
  /** Validade em dias (padrão: 30 para receitas e pedidos de exame). */
  @IsOptional() @IsInt() @Min(1) @Max(365) validDays?: number;
}

export class RequestDocumentDto {
  @IsUUID() doctorId: string;
  @IsEnum(DocumentType) type: DocumentType;
  @IsString() @MaxLength(1000) requestNote: string;
}

export class UpdateDocumentDto {
  @IsOptional() @IsString() @MaxLength(120) title?: string;
  @IsObject() content: Record<string, any>;
}

export class SignDocumentsDto {
  @IsArray() @ArrayNotEmpty() @IsUUID('all', { each: true }) ids: string[];
  @Matches(/^\d{6}$/, { message: 'PIN inválido' }) pin: string;
}

export class RejectDocumentDto {
  @IsString() @MaxLength(500) reason: string;
}
