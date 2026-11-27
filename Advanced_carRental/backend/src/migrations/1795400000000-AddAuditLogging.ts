import type { MigrationInterface, QueryRunner } from "typeorm";

const AUDITED_TABLES: Array<[table: string, pk: string]> = [
  ["rentals", "rental_id"],
  ["cars", "car_id"],
  ["users", "user_id"],
  ["payments", "payment_id"],
];

export class AddAuditLogging1795400000000 implements MigrationInterface {
  name = "AddAuditLogging1795400000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Partitioned parent table. The partition key must be part of the PK.
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "audit_id"   bigint GENERATED ALWAYS AS IDENTITY,
        "table_name" varchar(50) NOT NULL,
        "record_id"  int,
        "action"     varchar(10) NOT NULL,
        "old_data"   jsonb,
        "new_data"   jsonb,
        "changed_by" int,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY ("audit_id", "created_at")
      ) PARTITION BY RANGE ("created_at")
    `);

    // Catch-all so a missing monthly partition never breaks a write
    await queryRunner.query(
      `CREATE TABLE "audit_logs_default" PARTITION OF "audit_logs" DEFAULT`,
    );

    // Indexes on the parent are created on every partition automatically
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_table_record" ON "audit_logs" ("table_name", "record_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_changed_by" ON "audit_logs" ("changed_by")`,
    );

    // Helper to create one month's partition (call it monthly from a cron job)
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION create_audit_partition(month_start date)
      RETURNS void AS $$
      BEGIN
        EXECUTE format(
          'CREATE TABLE IF NOT EXISTS %I PARTITION OF audit_logs FOR VALUES FROM (%L) TO (%L)',
          'audit_logs_' || to_char(month_start, 'YYYY_MM'),
          month_start,
          (month_start + interval '1 month')::date
        );
      END;
      $$ LANGUAGE plpgsql
    `);

    // This month plus the next 3
    await queryRunner.query(`
      SELECT create_audit_partition(date_trunc('month', now() + (n || ' month')::interval)::date)
      FROM generate_series(0, 3) AS n
    `);

    // Generic trigger function; arg 0 is the table's primary key column
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION audit_trigger_fn()
      RETURNS trigger AS $$
      DECLARE
        pk_col  text  := TG_ARGV[0];
        old_row jsonb;
        new_row jsonb;
        uid     int   := NULLIF(current_setting('app.current_user_id', true), '')::int;
      BEGIN
        IF TG_OP IN ('UPDATE', 'DELETE') THEN
          old_row := to_jsonb(OLD) - 'password';
        END IF;
        IF TG_OP IN ('INSERT', 'UPDATE') THEN
          new_row := to_jsonb(NEW) - 'password';
        END IF;

        -- skip no-op updates
        IF TG_OP = 'UPDATE' AND old_row = new_row THEN
          RETURN NULL;
        END IF;

        INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data, changed_by)
        VALUES (
          TG_TABLE_NAME,
          ((COALESCE(new_row, old_row)) ->> pk_col)::int,
          TG_OP,
          old_row,
          new_row,
          uid
        );
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql
    `);

    for (const [table, pk] of AUDITED_TABLES) {
      await queryRunner.query(`
        CREATE TRIGGER "trg_audit_${table}"
        AFTER INSERT OR UPDATE OR DELETE ON "${table}"
        FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn('${pk}')
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const [table] of AUDITED_TABLES) {
      await queryRunner.query(
        `DROP TRIGGER IF EXISTS "trg_audit_${table}" ON "${table}"`,
      );
    }
    await queryRunner.query(`DROP FUNCTION IF EXISTS audit_trigger_fn()`);
    await queryRunner.query(
      `DROP FUNCTION IF EXISTS create_audit_partition(date)`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);
  }
}
