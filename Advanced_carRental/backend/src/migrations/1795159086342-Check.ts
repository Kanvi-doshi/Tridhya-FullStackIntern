// add rental_constraints for double-booking 
import { MigrationInterface, QueryRunner } from "typeorm";

export class Check1795159086342 implements MigrationInterface {
    name = 'Check1795159086342'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cars" ALTER COLUMN "specifications" SET DEFAULT '{}'::jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cars" ALTER COLUMN "specifications" SET DEFAULT '{}'`);
    }

}
