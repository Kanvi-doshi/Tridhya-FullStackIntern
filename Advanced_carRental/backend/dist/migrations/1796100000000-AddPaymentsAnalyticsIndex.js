export class AddPaymentsAnalyticsIndex1796100000000 {
    name = "AddPaymentsAnalyticsIndex1796100000000";
    async up(queryRunner) {
        await queryRunner.query(`CREATE INDEX "IDX_payments_status_paid_at" ON "payments" ("payment_status", "paid_at")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX "IDX_payments_status_paid_at"`);
    }
}
