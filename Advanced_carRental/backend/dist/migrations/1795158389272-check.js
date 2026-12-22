export class Check1795158389272 {
    name = 'Check1795158389272';
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "cars" ALTER COLUMN "specifications" SET DEFAULT '{}'::jsonb`);
        await queryRunner.query(`CREATE INDEX "IDX_cars_specifications" ON "cars" USING gin ("specifications") `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX "public"."IDX_cars_specifications"`);
        await queryRunner.query(`ALTER TABLE "cars" ALTER COLUMN "specifications" SET DEFAULT '{}'`);
    }
}
