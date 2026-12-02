import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddRefundedPaymentStatus1795900000000 implements MigrationInterface {
  name = "AddRefundedPaymentStatus1795900000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "payments_payment_status_enum" ADD VALUE IF NOT EXISTS 'Refunded'`,
    );
  }

  public async down(): Promise<void> {
    // Postgres cannot drop a single enum value; leaving 'Refunded' in place is harmless.
  }
}
