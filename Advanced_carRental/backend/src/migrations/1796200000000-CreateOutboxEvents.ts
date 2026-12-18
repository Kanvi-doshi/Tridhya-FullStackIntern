import type { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOutboxEvents1796200000000 implements MigrationInterface {
  name = "CreateOutboxEvents1796200000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "outbox_events" (
        "event_id" BIGSERIAL NOT NULL,
        "event_type" character varying(50) NOT NULL,
        "aggregate_type" character varying(30) NOT NULL,
        "aggregate_id" integer NOT NULL,
        "payload" jsonb NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'Pending',
        "attempts" integer NOT NULL DEFAULT 0,
        "next_attempt_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "last_error" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "processed_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_outbox_events" PRIMARY KEY ("event_id"),
        CONSTRAINT "CHK_outbox_status" CHECK ("status" IN ('Pending', 'Processed', 'Dead'))
      )
    `);
    // Only undelivered rows are indexed, so it stays tiny however many events pile up
    await queryRunner.query(
      `CREATE INDEX "IDX_outbox_pending" ON "outbox_events" ("next_attempt_at", "event_id") WHERE "status" = 'Pending'`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_outbox_aggregate" ON "outbox_events" ("aggregate_type", "aggregate_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "outbox_events"`);
  }
}
