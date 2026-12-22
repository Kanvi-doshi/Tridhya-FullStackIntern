export class AddRefundedPaymentStatus1795900000000 {
    name = "AddRefundedPaymentStatus1795900000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TYPE "payments_payment_status_enum" ADD VALUE IF NOT EXISTS 'Refunded'`);
    }
    async down() {
        // Postgres cannot drop a single enum value; leaving 'Refunded' in place is harmless.
    }
}
