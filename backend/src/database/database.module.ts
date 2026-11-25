import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { MedicalDocument } from '../documents/medical-document.entity';
import { InsurancePlan } from '../insurance/insurance-plan.entity';
import { ClinicalNote } from '../records/clinical-note.entity';
import { User } from '../users/user.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, InsurancePlan, Appointment, MedicalDocument, ClinicalNote])],
  providers: [SeedService],
})
export class DatabaseModule {}
