import { AsyncLocalStorage } from "node:async_hooks";

// Holds the logged-in user for the duration of one request, so the database
// audit triggers can record who made each change (see AuditUserSubscriber).
export const auditContext = new AsyncLocalStorage<{ user_id: number }>();
