import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Patch('users/me')
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(user.sub, dto);
  }

  @Get('doctors')
  doctors(@Query('specialty') specialty?: string) {
    return this.users.listDoctors(specialty);
  }

  @Get('doctors/specialties')
  specialties() {
    return this.users.listSpecialties();
  }

  @Get('doctors/:id/slots')
  slots(@Param('id', ParseUUIDPipe) id: string, @Query('date') date: string) {
    return this.users.availableSlots(id, date);
  }

  @Roles(Role.DOCTOR)
  @Get('patients')
  patients(@CurrentUser() user: AuthUser, @Query('q') q?: string) {
    return this.users.listPatientsOfDoctor(user.sub, q);
  }

  @Roles(Role.DOCTOR)
  @Get('patients/:id')
  patient(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.users.getPatientForDoctor(user.sub, id);
  }
}
