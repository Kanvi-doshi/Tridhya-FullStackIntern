var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index, Check, } from "typeorm";
export var OutboxStatus;
(function (OutboxStatus) {
    OutboxStatus["PENDING"] = "Pending";
    OutboxStatus["PROCESSED"] = "Processed";
    OutboxStatus["DEAD"] = "Dead";
})(OutboxStatus || (OutboxStatus = {}));
// The outbox: one row per business event, written in the same transaction as the change
// that caused it. A dispatcher (next step) delivers the rows and marks them Processed.
let OutboxEvent = class OutboxEvent {
    // bigint: comes back from Postgres as a string. Also the idempotency key for listeners.
    event_id;
    event_type;
    aggregate_type;
    aggregate_id;
    payload;
    status;
    attempts;
    next_attempt_at;
    last_error;
    created_at;
    processed_at;
    delivered_handlers;
};
__decorate([
    PrimaryGeneratedColumn("increment", { type: "bigint", name: "event_id" }),
    __metadata("design:type", String)
], OutboxEvent.prototype, "event_id", void 0);
__decorate([
    Column({ type: "varchar", length: 50, name: "event_type" }),
    __metadata("design:type", String)
], OutboxEvent.prototype, "event_type", void 0);
__decorate([
    Column({ type: "varchar", length: 30, name: "aggregate_type" }),
    __metadata("design:type", String)
], OutboxEvent.prototype, "aggregate_type", void 0);
__decorate([
    Column({ type: "int", name: "aggregate_id" }),
    __metadata("design:type", Number)
], OutboxEvent.prototype, "aggregate_id", void 0);
__decorate([
    Column({ type: "jsonb" }),
    __metadata("design:type", Object)
], OutboxEvent.prototype, "payload", void 0);
__decorate([
    Column({ type: "varchar", length: 20, default: OutboxStatus.PENDING }),
    __metadata("design:type", String)
], OutboxEvent.prototype, "status", void 0);
__decorate([
    Column({ type: "int", default: 0 }),
    __metadata("design:type", Number)
], OutboxEvent.prototype, "attempts", void 0);
__decorate([
    Column({
        type: "timestamptz",
        name: "next_attempt_at",
        default: () => "now()",
    }),
    __metadata("design:type", Date)
], OutboxEvent.prototype, "next_attempt_at", void 0);
__decorate([
    Column({ type: "text", name: "last_error", nullable: true }),
    __metadata("design:type", Object)
], OutboxEvent.prototype, "last_error", void 0);
__decorate([
    CreateDateColumn({ type: "timestamptz", name: "created_at" }),
    __metadata("design:type", Date)
], OutboxEvent.prototype, "created_at", void 0);
__decorate([
    Column({ type: "timestamptz", name: "processed_at", nullable: true }),
    __metadata("design:type", Object)
], OutboxEvent.prototype, "processed_at", void 0);
__decorate([
    Column({ type: "text", array: true, name: "delivered_handlers", default: () => "'{}'" }),
    __metadata("design:type", Array)
], OutboxEvent.prototype, "delivered_handlers", void 0);
OutboxEvent = __decorate([
    Entity("outbox_events"),
    Index("IDX_outbox_pending", ["next_attempt_at", "event_id"], {
        where: `"status" = 'Pending'`,
    }),
    Index("IDX_outbox_aggregate", ["aggregate_type", "aggregate_id"]),
    Check("CHK_outbox_status", `"status" IN ('Pending', 'Processed', 'Dead')`)
], OutboxEvent);
export { OutboxEvent };
