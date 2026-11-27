// 3 audit logging
import { MigrationInterface, QueryRunner } from "typeorm";

export class Check1795159333130 implements MigrationInterface {
    name = 'Check1795159333130'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cars" ALTER COLUMN "specifications" SET DEFAULT '{}'::jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cars" ALTER COLUMN "specifications" SET DEFAULT '{}'`);
    }

}
