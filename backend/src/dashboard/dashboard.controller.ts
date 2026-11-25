import { Controller, Get } from '@nestjs/common';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Roles(Role.DOCTOR)
  @Get('doctor')
  doctor(@CurrentUser() user: AuthUser) {
    return this.service.doctor(user.sub);
  }

  @Roles(Role.PATIENT)
  @Get('patient')
  patient(@CurrentUser() user: AuthUser) {
    return this.service.patient(user.sub);
  }
}
