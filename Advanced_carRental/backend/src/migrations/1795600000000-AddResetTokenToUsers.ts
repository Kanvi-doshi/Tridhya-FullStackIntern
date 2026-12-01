import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddResetTokenToUsers1795600000000 implements MigrationInterface {
  name = "AddResetTokenToUsers1795600000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
        ADD COLUMN "reset_token_hash" character varying(64),
        ADD COLUMN "reset_token_expires_at" TIMESTAMP WITH TIME ZONE
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_users_reset_token_hash" ON "users" ("reset_token_hash") WHERE "reset_token_hash" IS NOT NULL`,
    );

    // Keep reset-token data out of audit_logs (the trigger only stripped 'password')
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
          old_row := to_jsonb(OLD) - 'password' - 'reset_token_hash' - 'reset_token_expires_at';
        END IF;
        IF TG_OP IN ('INSERT', 'UPDATE') THEN
          new_row := to_jsonb(NEW) - 'password' - 'reset_token_hash' - 'reset_token_expires_at';
        END IF;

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
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_users_reset_token_hash"`);
    await queryRunner.query(`
      ALTER TABLE "users"
        DROP COLUMN "reset_token_hash",
        DROP COLUMN "reset_token_expires_at"
    `);
    // Note: down() leaves the updated audit function in place; it is backward compatible.
  }
}
