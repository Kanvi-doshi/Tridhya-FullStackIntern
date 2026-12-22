export class AddRefreshTokens1795500000000 {
    name = "AddRefreshTokens1795500000000";
    async up(queryRunner) {
        await queryRunner.query(`
      CREATE TABLE "refresh_tokens" (
        "refresh_token_id" SERIAL NOT NULL,
        "token_hash" character varying(64) NOT NULL,
        "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "revoked_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "user_id" integer NOT NULL,
        CONSTRAINT "PK_refresh_tokens" PRIMARY KEY ("refresh_token_id")
      )
    `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_refresh_tokens_hash" ON "refresh_tokens" ("token_hash")`);
        await queryRunner.query(`CREATE INDEX "IDX_refresh_tokens_user_id" ON "refresh_tokens" ("user_id")`);
        await queryRunner.query(`
      ALTER TABLE "refresh_tokens"
      ADD CONSTRAINT "FK_refresh_tokens_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    }
}
