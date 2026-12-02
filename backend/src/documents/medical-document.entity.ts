import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { DocumentStatus, DocumentType } from '../common/enums';
import { User } from '../users/user.entity';

export interface PrescriptionItem {
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

/**
 * Conteúdo varia conforme o tipo:
 *  - PRESCRIPTION: { items: PrescriptionItem[], notes? }
 *  - EXAM_REQUEST: { exams: string[], clinicalIndication? }
 *  - CERTIFICATE:  { days: number, cid?: string, text }
 *  - REPORT / REFERRAL: { text, specialty? }
 */
export type DocumentContent = Record<string, any>;

@Entity('medical_documents')
export class MedicalDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  type: DocumentType;

  @Column({ type: 'varchar' })
  status: DocumentStatus;

  @Column()
  title: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  patient: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  doctor: User;

  @ManyToOne(() => Appointment, { nullable: true, onDelete: 'SET NULL' })
  appointment?: Appointment | null;

  @Column({ type: 'simple-json' })
  content: DocumentContent;

  /** Observação do paciente ao solicitar (ex.: renovação de receita). */
  @Column({ type: 'text', nullable: true })
  requestNote?: string;

  @Column({ type: 'text', nullable: true })
  rejectionReason?: string;

  @Column({ nullable: true })
  signatureHash?: string;

  @Column({ nullable: true, unique: true })
  validationCode?: string;

  @Column({ type: 'timestamptz', nullable: true })
  signedAt?: Date;

  @Column({ type: 'timestamptz', nullable: true })
  validUntil?: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
