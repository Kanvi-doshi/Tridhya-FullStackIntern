var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, OneToMany, Index, Check, } from "typeorm";
import { Rental } from "./Rental.js";
export var CarStatus;
(function (CarStatus) {
    CarStatus["AVAILABLE"] = "Available";
    CarStatus["RENTED"] = "Rented";
    CarStatus["MAINTENANCE"] = "Maintenance";
})(CarStatus || (CarStatus = {}));
let Car = class Car {
    car_id;
    brand;
    model;
    year;
    image_url;
    registration_number;
    daily_rate;
    status;
    specifications;
    rentals;
    created_at;
    updated_at;
    deleted_at;
};
__decorate([
    PrimaryGeneratedColumn({ name: "car_id" }),
    __metadata("design:type", Number)
], Car.prototype, "car_id", void 0);
__decorate([
    Column({ type: "varchar", length: 100 }),
    __metadata("design:type", String)
], Car.prototype, "brand", void 0);
__decorate([
    Column({ type: "varchar", length: 100 }),
    __metadata("design:type", String)
], Car.prototype, "model", void 0);
__decorate([
    Column({ type: "smallint" }),
    __metadata("design:type", Number)
], Car.prototype, "year", void 0);
__decorate([
    Column({ type: "varchar", length: 500, name: "image_url", nullable: true }),
    __metadata("design:type", Object)
], Car.prototype, "image_url", void 0);
__decorate([
    Column({
        type: "varchar",
        length: 30,
        name: "registration_number",
    }),
    __metadata("design:type", String)
], Car.prototype, "registration_number", void 0);
__decorate([
    Column({ type: "numeric", precision: 10, scale: 2 }),
    __metadata("design:type", String)
], Car.prototype, "daily_rate", void 0);
__decorate([
    Column({
        type: "enum",
        enum: CarStatus,
        default: CarStatus.AVAILABLE,
    }),
    __metadata("design:type", String)
], Car.prototype, "status", void 0);
__decorate([
    Column({
        type: "jsonb",
        default: () => "'{}'::jsonb",
    }),
    __metadata("design:type", Object)
], Car.prototype, "specifications", void 0);
__decorate([
    OneToMany(() => Rental, (rental) => rental.car),
    __metadata("design:type", Object)
], Car.prototype, "rentals", void 0);
__decorate([
    CreateDateColumn({ type: "timestamptz", name: "created_at" }),
    __metadata("design:type", Date)
], Car.prototype, "created_at", void 0);
__decorate([
    UpdateDateColumn({ type: "timestamptz", name: "updated_at" }),
    __metadata("design:type", Date)
], Car.prototype, "updated_at", void 0);
__decorate([
    DeleteDateColumn({
        type: "timestamptz",
        name: "deleted_at",
        nullable: true,
    }),
    __metadata("design:type", Object)
], Car.prototype, "deleted_at", void 0);
Car = __decorate([
    Entity("cars"),
    Index("UQ_cars_registration", ["registration_number"], {
        unique: true,
        where: '"deleted_at" IS NULL',
    }),
    Index("IDX_cars_status", ["status"]),
    Index("IDX_cars_specifications", ["specifications"], { type: "gin" }),
    Index("IDX_cars_brand", ["brand"]),
    Index("IDX_cars_daily_rate", ["daily_rate"]),
    Check("CHK_cars_daily_rate", `"daily_rate" > 0`),
    Check("CHK_cars_year", `"year" BETWEEN 1886 AND 2100`)
], Car);
export { Car };
