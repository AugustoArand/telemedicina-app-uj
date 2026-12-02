import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796217862167 implements MigrationInterface {
    name = 'InitialSchema1796217862167'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "insurance_plans" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "ansCode" character varying, "active" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_0ca9bdffff7569be26403837b10" UNIQUE ("name"), CONSTRAINT "PK_126589a8cdea7f2a3e64caa3b37" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "email" character varying NOT NULL, "passwordHash" character varying NOT NULL, "role" character varying NOT NULL DEFAULT 'PATIENT', "cpf" character varying, "phone" character varying, "birthDate" date, "careType" character varying, "insuranceCardNumber" character varying, "bloodType" character varying, "allergies" text, "chronicConditions" text, "currentMedications" text, "crm" character varying, "crmUf" character varying, "specialty" character varying, "bio" text, "consultationPrice" real, "signaturePinHash" character varying, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "insurancePlanId" uuid, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "appointments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "startsAt" TIMESTAMP WITH TIME ZONE NOT NULL, "durationMinutes" integer NOT NULL DEFAULT '30', "modality" character varying NOT NULL DEFAULT 'TELE', "status" character varying NOT NULL DEFAULT 'SCHEDULED', "billing" character varying NOT NULL, "reason" text, "roomCode" character varying NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "patientId" uuid, "doctorId" uuid, "insurancePlanId" uuid, CONSTRAINT "PK_4a437a9a27e948726b8bb3e36ad" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d834f30bb223321eac0473c75d" ON "appointments" ("doctorId", "startsAt") `);
        await queryRunner.query(`CREATE TABLE "clinical_notes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "subjective" text, "objective" text, "assessment" text, "plan" text, "cid" character varying, "vitals" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "patientId" uuid, "doctorId" uuid, "appointmentId" uuid, CONSTRAINT "PK_590ad4cecf429ecc12e8202cbb4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "medical_documents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" character varying NOT NULL, "status" character varying NOT NULL, "title" character varying NOT NULL, "content" text NOT NULL, "requestNote" text, "rejectionReason" text, "signatureHash" character varying, "validationCode" character varying, "signedAt" TIMESTAMP WITH TIME ZONE, "validUntil" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "patientId" uuid, "doctorId" uuid, "appointmentId" uuid, CONSTRAINT "UQ_7b9115485921a61e62deb615092" UNIQUE ("validationCode"), CONSTRAINT "PK_4fbc002ccb937c26d28c9bd6287" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_7706efba2109badd6c7c841a647" FOREIGN KEY ("insurancePlanId") REFERENCES "insurance_plans"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "appointments" ADD CONSTRAINT "FK_13c2e57cb81b44f062ba24df57d" FOREIGN KEY ("patientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "appointments" ADD CONSTRAINT "FK_0c1af27b469cb8dca420c160d65" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "appointments" ADD CONSTRAINT "FK_f7cc88a411720edaebdb377fc1e" FOREIGN KEY ("insurancePlanId") REFERENCES "insurance_plans"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "clinical_notes" ADD CONSTRAINT "FK_f3aad3f611d98765f4c30adba9f" FOREIGN KEY ("patientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "clinical_notes" ADD CONSTRAINT "FK_9ed3d71a5e79bf51e7cfeb96466" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "clinical_notes" ADD CONSTRAINT "FK_5d093a3c4549a70dabfccf8dc9b" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "medical_documents" ADD CONSTRAINT "FK_574ace2f0f9017708537e8fd8bd" FOREIGN KEY ("patientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "medical_documents" ADD CONSTRAINT "FK_78ebbe1621edd9b1faa7a146ec1" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "medical_documents" ADD CONSTRAINT "FK_e68f8dafddba4b894fb42c6c538" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "medical_documents" DROP CONSTRAINT "FK_e68f8dafddba4b894fb42c6c538"`);
        await queryRunner.query(`ALTER TABLE "medical_documents" DROP CONSTRAINT "FK_78ebbe1621edd9b1faa7a146ec1"`);
        await queryRunner.query(`ALTER TABLE "medical_documents" DROP CONSTRAINT "FK_574ace2f0f9017708537e8fd8bd"`);
        await queryRunner.query(`ALTER TABLE "clinical_notes" DROP CONSTRAINT "FK_5d093a3c4549a70dabfccf8dc9b"`);
        await queryRunner.query(`ALTER TABLE "clinical_notes" DROP CONSTRAINT "FK_9ed3d71a5e79bf51e7cfeb96466"`);
        await queryRunner.query(`ALTER TABLE "clinical_notes" DROP CONSTRAINT "FK_f3aad3f611d98765f4c30adba9f"`);
        await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT "FK_f7cc88a411720edaebdb377fc1e"`);
        await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT "FK_0c1af27b469cb8dca420c160d65"`);
        await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT "FK_13c2e57cb81b44f062ba24df57d"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_7706efba2109badd6c7c841a647"`);
        await queryRunner.query(`DROP TABLE "medical_documents"`);
        await queryRunner.query(`DROP TABLE "clinical_notes"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d834f30bb223321eac0473c75d"`);
        await queryRunner.query(`DROP TABLE "appointments"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TABLE "insurance_plans"`);
    }

}
