import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { MedicalDocument } from '../documents/medical-document.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [TypeOrmModule.forFeature([Appointment, MedicalDocument])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
