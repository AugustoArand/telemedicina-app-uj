import { IsObject, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateNoteDto {
  @IsOptional() @IsUUID() appointmentId?: string;
  @IsOptional() @IsString() @MaxLength(5000) subjective?: string;
  @IsOptional() @IsString() @MaxLength(5000) objective?: string;
  @IsOptional() @IsString() @MaxLength(5000) assessment?: string;
  @IsOptional() @IsString() @MaxLength(5000) plan?: string;
  @IsOptional() @IsString() @MaxLength(10) cid?: string;
  @IsOptional() @IsObject() vitals?: Record<string, any>;
}
