export class AddDeliveredHandlers1796300000000 {
    name = "AddDeliveredHandlers1796300000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "outbox_events" ADD "delivered_handlers" text array NOT NULL DEFAULT '{}'`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "outbox_events" DROP COLUMN "delivered_handlers"`);
    }
}
