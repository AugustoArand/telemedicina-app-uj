import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InsurancePlan } from './insurance-plan.entity';

@Injectable()
export class InsuranceService {
  constructor(@InjectRepository(InsurancePlan) private readonly repo: Repository<InsurancePlan>) {}

  findActive() {
    return this.repo.find({ where: { active: true }, order: { name: 'ASC' } });
  }

  findById(id: string) {
    return this.repo.findOne({ where: { id, active: true } });
  }
}
