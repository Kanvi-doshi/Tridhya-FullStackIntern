import { MigrationInterface, QueryRunner } from "typeorm";

export class Check1795158389272 implements MigrationInterface {
    name = 'Check1795158389272'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cars" ALTER COLUMN "specifications" SET DEFAULT '{}'::jsonb`);
        await queryRunner.query(`CREATE INDEX "IDX_cars_specifications" ON "cars" USING gin ("specifications") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_cars_specifications"`);
        await queryRunner.query(`ALTER TABLE "cars" ALTER COLUMN "specifications" SET DEFAULT '{}'`);
    }

}
