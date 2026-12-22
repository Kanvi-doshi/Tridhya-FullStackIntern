export class Check1795159086342 {
    name = 'Check1795159086342';
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "cars" ALTER COLUMN "specifications" SET DEFAULT '{}'::jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "cars" ALTER COLUMN "specifications" SET DEFAULT '{}'`);
    }
}
