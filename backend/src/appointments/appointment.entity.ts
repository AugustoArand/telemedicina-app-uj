import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { AppointmentModality, AppointmentStatus, CareType } from '../common/enums';
import { InsurancePlan } from '../insurance/insurance-plan.entity';
import { User } from '../users/user.entity';

@Entity('appointments')
@Index(['doctor', 'startsAt'])
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  patient: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  doctor: User;

  @Column({ type: 'timestamptz' })
  startsAt: Date;

  @Column({ default: 30 })
  durationMinutes: number;

  @Column({ type: 'varchar', default: AppointmentModality.TELE })
  modality: AppointmentModality;

  @Column({ type: 'varchar', default: AppointmentStatus.SCHEDULED })
  status: AppointmentStatus;

  @Column({ type: 'varchar' })
  billing: CareType;

  @ManyToOne(() => InsurancePlan, { nullable: true, eager: true, onDelete: 'SET NULL' })
  insurancePlan?: InsurancePlan | null;

  @Column({ type: 'text', nullable: true })
  reason?: string;

  /** Identificador da sala de vídeo da teleconsulta. */
  @Column()
  roomCode: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
