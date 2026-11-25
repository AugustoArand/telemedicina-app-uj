import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('insurance_plans')
export class InsurancePlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ nullable: true })
  ansCode?: string;

  @Column({ default: true })
  active: boolean;
}
