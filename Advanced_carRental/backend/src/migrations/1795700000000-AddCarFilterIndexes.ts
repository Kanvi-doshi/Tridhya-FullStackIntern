import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddCarFilterIndexes1795700000000 implements MigrationInterface {
  name = "AddCarFilterIndexes1795700000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_cars_brand" ON "cars" ("brand")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_cars_daily_rate" ON "cars" ("daily_rate")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_cars_daily_rate"`);
    await queryRunner.query(`DROP INDEX "IDX_cars_brand"`);
  }
}
