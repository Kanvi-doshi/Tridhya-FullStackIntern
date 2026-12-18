import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddDeliveredHandlers1796300000000 implements MigrationInterface {
  name = "AddDeliveredHandlers1796300000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "outbox_events" ADD "delivered_handlers" text array NOT NULL DEFAULT '{}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "outbox_events" DROP COLUMN "delivered_handlers"`,
    );
  }
}
