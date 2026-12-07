import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddPaymentsAnalyticsIndex1796100000000 implements MigrationInterface {
  name = "AddPaymentsAnalyticsIndex1796100000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "IDX_payments_status_paid_at" ON "payments" ("payment_status", "paid_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_payments_status_paid_at"`);
  }
}
