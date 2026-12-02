import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CareType, Role } from '../common/enums';
import { InsurancePlan } from '../insurance/insurance-plan.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  passwordHash: string;

  @Column({ type: 'varchar', default: Role.PATIENT })
  role: Role;

  @Column({ nullable: true })
  cpf?: string;

  @Column({ nullable: true })
  phone?: string;

  @Column({ type: 'date', nullable: true })
  birthDate?: string;

  // ---------- Paciente ----------
  @Column({ type: 'varchar', nullable: true })
  careType?: CareType;

  @ManyToOne(() => InsurancePlan, { nullable: true, eager: true, onDelete: 'SET NULL' })
  insurancePlan?: InsurancePlan | null;

  @Column({ nullable: true })
  insuranceCardNumber?: string;

  @Column({ nullable: true })
  bloodType?: string;

  @Column({ type: 'simple-json', nullable: true })
  allergies?: string[];

  @Column({ type: 'simple-json', nullable: true })
  chronicConditions?: string[];

  @Column({ type: 'simple-json', nullable: true })
  currentMedications?: string[];

  // ---------- Médico ----------
  @Column({ nullable: true })
  crm?: string;

  @Column({ nullable: true })
  crmUf?: string;

  @Column({ nullable: true })
  specialty?: string;

  @Column({ type: 'text', nullable: true })
  bio?: string;

  @Column({ type: 'real', nullable: true })
  consultationPrice?: number;

  /** Hash do PIN usado para assinar documentos (simulação de certificado digital). */
  @Column({ nullable: true, select: false })
  signaturePinHash?: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
