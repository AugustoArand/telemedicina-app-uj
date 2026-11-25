import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { InsuranceService } from './insurance.service';

@Controller('insurance-plans')
export class InsuranceController {
  constructor(private readonly service: InsuranceService) {}

  @Public()
  @Get()
  list() {
    return this.service.findActive();
  }
}
