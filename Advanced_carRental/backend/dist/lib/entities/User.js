var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, ManyToOne, OneToMany, JoinColumn, Index, } from "typeorm";
import { Rental } from "./Rental.js";
import { Role } from "./Role.js";
let User = class User {
    user_id;
    first_name;
    last_name;
    email;
    password;
    reset_token_hash;
    reset_token_expires_at;
    phone;
    role_id;
    role;
    rentals;
    created_at;
    updated_at;
    deleted_at;
};
__decorate([
    PrimaryGeneratedColumn({ name: "user_id" }),
    __metadata("design:type", Number)
], User.prototype, "user_id", void 0);
__decorate([
    Column({ type: "varchar", length: 100 }),
    __metadata("design:type", String)
], User.prototype, "first_name", void 0);
__decorate([
    Column({ type: "varchar", length: 100 }),
    __metadata("design:type", String)
], User.prototype, "last_name", void 0);
__decorate([
    Column({ type: "varchar", length: 150 }),
    __metadata("design:type", String)
], User.prototype, "email", void 0);
__decorate([
    Column({ type: "varchar", length: 255, select: false }),
    __metadata("design:type", String)
], User.prototype, "password", void 0);
__decorate([
    Column({
        type: "varchar",
        length: 64,
        name: "reset_token_hash",
        nullable: true,
        select: false,
    }),
    __metadata("design:type", Object)
], User.prototype, "reset_token_hash", void 0);
__decorate([
    Column({
        type: "timestamptz",
        name: "reset_token_expires_at",
        nullable: true,
        select: false,
    }),
    __metadata("design:type", Object)
], User.prototype, "reset_token_expires_at", void 0);
__decorate([
    Column({ type: "varchar", length: 20 }),
    __metadata("design:type", String)
], User.prototype, "phone", void 0);
__decorate([
    Column({ type: "int", name: "role_id" }),
    __metadata("design:type", Number)
], User.prototype, "role_id", void 0);
__decorate([
    ManyToOne(() => Role, (role) => role.users, {
        nullable: false,
        onDelete: "RESTRICT",
    }),
    JoinColumn({ name: "role_id" }),
    __metadata("design:type", Object)
], User.prototype, "role", void 0);
__decorate([
    OneToMany(() => Rental, (rental) => rental.user),
    __metadata("design:type", Object)
], User.prototype, "rentals", void 0);
__decorate([
    CreateDateColumn({ type: "timestamptz", name: "created_at" }),
    __metadata("design:type", Date)
], User.prototype, "created_at", void 0);
__decorate([
    UpdateDateColumn({ type: "timestamptz", name: "updated_at" }),
    __metadata("design:type", Date)
], User.prototype, "updated_at", void 0);
__decorate([
    DeleteDateColumn({
        type: "timestamptz",
        name: "deleted_at",
        nullable: true,
    }),
    __metadata("design:type", Object)
], User.prototype, "deleted_at", void 0);
User = __decorate([
    Entity("users"),
    Index("idx_users_email", ["email"], {
        unique: true,
        where: '"deleted_at" IS NULL',
    }),
    Index("UQ_users_reset_token_hash", ["reset_token_hash"], {
        unique: true,
        where: '"reset_token_hash" IS NOT NULL',
    })
], User);
export { User };
