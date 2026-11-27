import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddRentalConstraints1795300000000 implements MigrationInterface {
  name = "AddRentalConstraints1795300000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Lets a gist index compare plain integers (car_id WITH =)
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS btree_gist`);

    await queryRunner.query(
      `ALTER TABLE "rentals" ADD CONSTRAINT "CHK_rentals_dates" CHECK ("end_date" >= "start_date")`,
    );

    // Same car cannot have two live rentals whose date ranges overlap
    await queryRunner.query(
      `ALTER TABLE "rentals" ADD CONSTRAINT "EXCL_rentals_no_overlap"
       EXCLUDE USING gist ("car_id" WITH =, daterange("start_date", "end_date", '[]') WITH &&)
       WHERE ("status" IN ('Pending', 'Confirmed', 'Active'))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rentals" DROP CONSTRAINT "EXCL_rentals_no_overlap"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rentals" DROP CONSTRAINT "CHK_rentals_dates"`,
    );
  }
}
