import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InsuranceController } from './insurance.controller';
import { InsurancePlan } from './insurance-plan.entity';
import { InsuranceService } from './insurance.service';

@Module({
  imports: [TypeOrmModule.forFeature([InsurancePlan])],
  controllers: [InsuranceController],
  providers: [InsuranceService],
  exports: [InsuranceService],
})
export class InsuranceModule {}
