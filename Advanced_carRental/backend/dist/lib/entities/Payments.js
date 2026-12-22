var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne, JoinColumn, Check, Index, } from "typeorm";
import { Rental } from "./Rental.js";
export var PaymentMethod;
(function (PaymentMethod) {
    PaymentMethod["CASH"] = "Cash";
    PaymentMethod["CARD"] = "Card";
    PaymentMethod["UPI"] = "UPI";
})(PaymentMethod || (PaymentMethod = {}));
export var PaymentStatus;
(function (PaymentStatus) {
    PaymentStatus["PENDING"] = "Pending";
    PaymentStatus["COMPLETED"] = "Completed";
    PaymentStatus["FAILED"] = "Failed";
    PaymentStatus["REFUNDED"] = "Refunded";
})(PaymentStatus || (PaymentStatus = {}));
let Payment = class Payment {
    payment_id;
    rental;
    amount;
    payment_method;
    payment_status;
    paid_at;
    created_at;
};
__decorate([
    PrimaryGeneratedColumn({ name: "payment_id" }),
    __metadata("design:type", Number)
], Payment.prototype, "payment_id", void 0);
__decorate([
    OneToOne(() => Rental, (rental) => rental.payment, {
        nullable: false,
        onDelete: "RESTRICT",
    }),
    JoinColumn({ name: "rental_id" }),
    __metadata("design:type", Object)
], Payment.prototype, "rental", void 0);
__decorate([
    Column({ type: "numeric", precision: 12, scale: 2 }),
    __metadata("design:type", String)
], Payment.prototype, "amount", void 0);
__decorate([
    Column({
        type: "enum",
        enum: PaymentMethod,
    }),
    __metadata("design:type", String)
], Payment.prototype, "payment_method", void 0);
__decorate([
    Column({
        type: "enum",
        enum: PaymentStatus,
        default: PaymentStatus.PENDING,
    }),
    __metadata("design:type", String)
], Payment.prototype, "payment_status", void 0);
__decorate([
    Column({
        type: "timestamptz",
        nullable: true,
        name: "paid_at",
    }),
    __metadata("design:type", Object)
], Payment.prototype, "paid_at", void 0);
__decorate([
    CreateDateColumn({ type: "timestamptz", name: "created_at" }),
    __metadata("design:type", Date)
], Payment.prototype, "created_at", void 0);
Payment = __decorate([
    Entity("payments"),
    Index("IDX_payments_status_paid_at", ["payment_status", "paid_at"]),
    Check("CHK_payments_amount", `"amount" > 0`),
    Check("CHK_payments_paid_at", `("payment_status" IN ('Pending', 'Failed')) = ("paid_at" IS NULL)`)
], Payment);
export { Payment };
