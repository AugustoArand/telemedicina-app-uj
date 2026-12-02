import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { User } from '../users/user.entity';

export interface Vitals {
  bloodPressure?: string;
  heartRate?: number;
  temperature?: number;
  weight?: number;
  height?: number;
  spo2?: number;
}

/** Evolução clínica no formato SOAP (Subjetivo, Objetivo, Avaliação, Plano). */
@Entity('clinical_notes')
export class ClinicalNote {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  patient: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  doctor: User;

  @ManyToOne(() => Appointment, { nullable: true, onDelete: 'SET NULL' })
  appointment?: Appointment | null;

  @Column({ type: 'text', nullable: true }) subjective?: string;
  @Column({ type: 'text', nullable: true }) objective?: string;
  @Column({ type: 'text', nullable: true }) assessment?: string;
  @Column({ type: 'text', nullable: true }) plan?: string;
  @Column({ nullable: true }) cid?: string;

  @Column({ type: 'simple-json', nullable: true })
  vitals?: Vitals;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
