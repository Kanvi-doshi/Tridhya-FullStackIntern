var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToOne, JoinColumn, Index, Check, Exclusion, } from "typeorm";
import { User } from "./User.js";
import { Car } from "./Car.js";
import { Payment } from "./Payments.js";
export var RentalStatus;
(function (RentalStatus) {
    RentalStatus["PENDING"] = "Pending";
    RentalStatus["CONFIRMED"] = "Confirmed";
    RentalStatus["ACTIVE"] = "Active";
    RentalStatus["COMPLETED"] = "Completed";
    RentalStatus["CANCELLED"] = "Cancelled";
})(RentalStatus || (RentalStatus = {}));
let Rental = class Rental {
    rental_id;
    user;
    car;
    start_date;
    end_date;
    total_amount;
    status;
    payment;
    created_at;
    updated_at;
};
__decorate([
    PrimaryGeneratedColumn({ name: "rental_id" }),
    __metadata("design:type", Number)
], Rental.prototype, "rental_id", void 0);
__decorate([
    ManyToOne(() => User, (user) => user.rentals, {
        nullable: false,
        onDelete: "RESTRICT",
    }),
    JoinColumn({ name: "user_id" }),
    __metadata("design:type", Object)
], Rental.prototype, "user", void 0);
__decorate([
    ManyToOne(() => Car, (car) => car.rentals, {
        nullable: false,
        onDelete: "RESTRICT",
    }),
    JoinColumn({ name: "car_id" }),
    __metadata("design:type", Object)
], Rental.prototype, "car", void 0);
__decorate([
    Column({ type: "date", name: "start_date" }),
    __metadata("design:type", String)
], Rental.prototype, "start_date", void 0);
__decorate([
    Column({ type: "date", name: "end_date" }),
    __metadata("design:type", String)
], Rental.prototype, "end_date", void 0);
__decorate([
    Column({ type: "numeric", precision: 12, scale: 2 }),
    __metadata("design:type", String)
], Rental.prototype, "total_amount", void 0);
__decorate([
    Column({
        type: "enum",
        enum: RentalStatus,
        default: RentalStatus.PENDING,
    }),
    __metadata("design:type", String)
], Rental.prototype, "status", void 0);
__decorate([
    OneToOne(() => Payment, (payment) => payment.rental),
    __metadata("design:type", Object)
], Rental.prototype, "payment", void 0);
__decorate([
    CreateDateColumn({ type: "timestamptz", name: "created_at" }),
    __metadata("design:type", Date)
], Rental.prototype, "created_at", void 0);
__decorate([
    UpdateDateColumn({ type: "timestamptz", name: "updated_at" }),
    __metadata("design:type", Date)
], Rental.prototype, "updated_at", void 0);
Rental = __decorate([
    Entity("rentals"),
    Index("IDX_rentals_user_id", ["user"]),
    Index("IDX_rentals_car_status_dates", [
        "car",
        "status",
        "start_date",
        "end_date",
    ]),
    Check("CHK_rentals_dates", `"end_date" >= "start_date"`),
    Check("CHK_rentals_total_amount", `"total_amount" >= 0`),
    Exclusion("EXCL_rentals_no_overlap", `USING gist ("car_id" WITH =, daterange("start_date", "end_date", '[]') WITH &&) WHERE ("status" IN ('Pending', 'Confirmed', 'Active'))`)
], Rental);
export { Rental };
