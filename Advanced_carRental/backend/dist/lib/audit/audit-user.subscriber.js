var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { EventSubscriber } from "typeorm";
import { auditContext } from "./audit-context.js";
// Runs right after every BEGIN. It tells Postgres who is acting, for this
// transaction only (the `true` below), so audit_trigger_fn can fill changed_by.
let AuditUserSubscriber = class AuditUserSubscriber {
    async afterTransactionStart(event) {
        const user_id = auditContext.getStore()?.user_id;
        if (user_id) {
            await event.queryRunner.query("SELECT set_config('app.current_user_id', $1, true)", [String(user_id)]);
        }
    }
};
AuditUserSubscriber = __decorate([
    EventSubscriber()
], AuditUserSubscriber);
export { AuditUserSubscriber };
