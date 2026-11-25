import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { DocumentsService } from './documents.service';
import {
  CreateDocumentDto, ListDocumentsDto, RejectDocumentDto, RequestDocumentDto, SignDocumentsDto, UpdateDocumentDto,
} from './dto/documents.dto';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly service: DocumentsService) {}

  @Public()
  @Get('verify/:code')
  verify(@Param('code') code: string) {
    return this.service.verify(code);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() q: ListDocumentsDto) {
    return this.service.list(user, q);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(user, id);
  }

  @Roles(Role.DOCTOR)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateDocumentDto) {
    return this.service.createByDoctor(user.sub, dto);
  }

  @Roles(Role.PATIENT)
  @Post('request')
  request(@CurrentUser() user: AuthUser, @Body() dto: RequestDocumentDto) {
    return this.service.requestByPatient(user.sub, dto);
  }

  @Roles(Role.DOCTOR)
  @Post('sign')
  sign(@CurrentUser() user: AuthUser, @Body() dto: SignDocumentsDto) {
    return this.service.sign(user.sub, dto);
  }

  @Roles(Role.DOCTOR)
  @Patch(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDocumentDto) {
    return this.service.update(user.sub, id, dto);
  }

  @Roles(Role.DOCTOR)
  @Post(':id/reject')
  reject(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RejectDocumentDto) {
    return this.service.reject(user.sub, id, dto.reason);
  }
}
