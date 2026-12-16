import { MigrationInterface, QueryRunner } from "typeorm";

export class InitTransaction1797316915794 implements MigrationInterface {
    name = 'InitTransaction1797316915794'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."transaction_type_enum" AS ENUM('WITHDRAWL', 'DEPOSIT', 'TRANSFER')`);
        await queryRunner.query(`CREATE TABLE "transaction" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "operationId" uuid NOT NULL, "amount" bigint NOT NULL, "type" "public"."transaction_type_enum" NOT NULL, CONSTRAINT "PK_89eadb93a89810556e1cbcd6ab9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_605baeb040ff0fae995404cea3" ON "transaction"  ("userId") `);
        await queryRunner.query(`CREATE INDEX "IDX_263d41ad9ab8ab02e9d5911308" ON "transaction"  ("operationId") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_263d41ad9ab8ab02e9d5911308"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_605baeb040ff0fae995404cea3"`);
        await queryRunner.query(`DROP TABLE "transaction"`);
        await queryRunner.query(`DROP TYPE "public"."transaction_type_enum"`);
    }

}
