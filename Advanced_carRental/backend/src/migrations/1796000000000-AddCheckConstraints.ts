import type { MigrationInterface, QueryRunner } from "typeorm";

// Data rules enforced by the database itself, so bad data can't get in through
// a script, psql, or any future code path that skips the API validation.
export class AddCheckConstraints1796000000000 implements MigrationInterface {
  name = "AddCheckConstraints1796000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "cars" ADD CONSTRAINT "CHK_cars_daily_rate" CHECK ("daily_rate" > 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "cars" ADD CONSTRAINT "CHK_cars_year" CHECK ("year" BETWEEN 1886 AND 2100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "rentals" ADD CONSTRAINT "CHK_rentals_total_amount" CHECK ("total_amount" >= 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" ADD CONSTRAINT "CHK_payments_amount" CHECK ("amount" > 0)`,
    );
    // paid_at is empty exactly while no money was received (Pending or Failed); Completed an Refunded payments always have it. Written without naming 'Refunded' because Postgres won't let a new enum value be used in the same transaction that added it.
    await queryRunner.query(`
      ALTER TABLE "payments" ADD CONSTRAINT "CHK_payments_paid_at"
      CHECK (("payment_status" IN ('Pending', 'Failed')) = ("paid_at" IS NULL))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "payments" DROP CONSTRAINT "CHK_payments_paid_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" DROP CONSTRAINT "CHK_payments_amount"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rentals" DROP CONSTRAINT "CHK_rentals_total_amount"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cars" DROP CONSTRAINT "CHK_cars_year"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cars" DROP CONSTRAINT "CHK_cars_daily_rate"`,
    );
  }
}
