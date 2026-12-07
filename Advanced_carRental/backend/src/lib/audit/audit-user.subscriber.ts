import { EventSubscriber } from "typeorm";
import type { EntitySubscriberInterface, TransactionStartEvent } from "typeorm";
import { auditContext } from "./audit-context.js";

// Runs right after every BEGIN. It tells Postgres who is acting, for this
// transaction only (the `true` below), so audit_trigger_fn can fill changed_by.
@EventSubscriber()
export class AuditUserSubscriber implements EntitySubscriberInterface {
  async afterTransactionStart(event: TransactionStartEvent) {
    const user_id = auditContext.getStore()?.user_id;
    if (user_id) {
      await event.queryRunner.query(
        "SELECT set_config('app.current_user_id', $1, true)",
        [String(user_id)],
      );
    }
  }
}
