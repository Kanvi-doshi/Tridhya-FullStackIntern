var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryColumn, Column } from "typeorm";
let AuditLog = class AuditLog {
    audit_id;
    created_at;
    table_name;
    record_id;
    action;
    old_data;
    new_data;
    changed_by;
};
__decorate([
    PrimaryColumn({ type: "bigint", name: "audit_id" }),
    __metadata("design:type", String)
], AuditLog.prototype, "audit_id", void 0);
__decorate([
    PrimaryColumn({ type: "timestamptz", name: "created_at" }),
    __metadata("design:type", Date)
], AuditLog.prototype, "created_at", void 0);
__decorate([
    Column({ type: "varchar", length: 50, name: "table_name" }),
    __metadata("design:type", String)
], AuditLog.prototype, "table_name", void 0);
__decorate([
    Column({ type: "int", name: "record_id", nullable: true }),
    __metadata("design:type", Object)
], AuditLog.prototype, "record_id", void 0);
__decorate([
    Column({ type: "varchar", length: 10 }),
    __metadata("design:type", String)
], AuditLog.prototype, "action", void 0);
__decorate([
    Column({ type: "jsonb", name: "old_data", nullable: true }),
    __metadata("design:type", Object)
], AuditLog.prototype, "old_data", void 0);
__decorate([
    Column({ type: "jsonb", name: "new_data", nullable: true }),
    __metadata("design:type", Object)
], AuditLog.prototype, "new_data", void 0);
__decorate([
    Column({ type: "int", name: "changed_by", nullable: true }),
    __metadata("design:type", Object)
], AuditLog.prototype, "changed_by", void 0);
AuditLog = __decorate([
    Entity("audit_logs", { synchronize: false })
], AuditLog);
export { AuditLog };
