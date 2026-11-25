import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { CreateNoteDto } from './dto/create-note.dto';
import { RecordsService } from './records.service';

@Controller('records')
export class RecordsController {
  constructor(private readonly service: RecordsService) {}

  @Roles(Role.PATIENT)
  @Get('me')
  mine(@CurrentUser() user: AuthUser) {
    return this.service.listMine(user.sub);
  }

  @Roles(Role.DOCTOR)
  @Get(':patientId')
  list(@CurrentUser() user: AuthUser, @Param('patientId', ParseUUIDPipe) patientId: string) {
    return this.service.listForDoctor(user.sub, patientId);
  }

  @Roles(Role.DOCTOR)
  @Post(':patientId')
  create(
    @CurrentUser() user: AuthUser,
    @Param('patientId', ParseUUIDPipe) patientId: string,
    @Body() dto: CreateNoteDto,
  ) {
    return this.service.create(user.sub, patientId, dto);
  }
}
