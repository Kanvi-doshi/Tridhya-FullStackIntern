import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddCarImage1795800000000 implements MigrationInterface {
  name = "AddCarImage1795800000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "cars" ADD COLUMN "image_url" character varying(500)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "cars" DROP COLUMN "image_url"`);
  }
}
