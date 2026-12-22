import { AppDataSource } from "../config/db.js";
import { HANDLERS } from "./outbox.js";
// All the knobs in one place (exported so tests can shorten the waits).
export const dispatcherConfig = {
    BATCH_SIZE: 20, // events claimed per round
    POLL_MS: 2000, // pause between rounds when there is nothing to do
    LEASE_SECONDS: 60, // a claimed event is hidden from other workers this long (crash recovery)
    HANDLER_TIMEOUT_MS: 30_000, // a handler that takes longer counts as failed
    MAX_ATTEMPTS: 5, // after this many failures the event becomes Dead
};
// One round: claim due events, run their handlers, record the outcome. Returns how many it claimed.
export const dispatchOnce = async () => {
    const { BATCH_SIZE, LEASE_SECONDS, HANDLER_TIMEOUT_MS, MAX_ATTEMPTS } = dispatcherConfig;
    // 1. CLAIM. A single statement, so no transaction stays open while handlers run (a slow handler must not hold a connection
    //  "idle in transaction"). Claiming pushes next_attempt_at into the  future: other workers skip these rows, and if this process dies the lease simply runs out
    //    and the events become due again. SKIP LOCKED lets several workers claim at the same time
    //    without ever receiving the same row. attempts is counted here, so a crash counts as an attempt.
    const [claimed] = await AppDataSource.query(`UPDATE outbox_events
        SET attempts = attempts + 1,
            next_attempt_at = now() + make_interval(secs => $2)
      WHERE event_id IN (
              SELECT event_id FROM outbox_events
               WHERE status = 'Pending' AND next_attempt_at <= now()
               ORDER BY next_attempt_at, event_id
               LIMIT $1
                 FOR UPDATE SKIP LOCKED)
      RETURNING event_id::text, event_type, aggregate_type, aggregate_id, payload, attempts, delivered_handlers`, [BATCH_SIZE, LEASE_SECONDS]);
    claimed.sort((a, b) => (BigInt(a.event_id) < BigInt(b.event_id) ? -1 : 1)); // oldest first
    // console.log("[dispatcher] Claimed events:", claimed.length);
    // 2. DELIVER each event to its handlers.
    for (const event of claimed) {
        try {
            for (const handler of HANDLERS[event.event_type] ?? []) {
                // skip handlers that already succeeded on an earlier attempt (another handler failed)
                if (event.delivered_handlers.includes(handler.name))
                    continue;
                let timer;
                // console.log("[dispatcher] Executing handler:", handler.name);
                await Promise.race([
                    handler.run(event),
                    new Promise((_, reject) => {
                        timer = setTimeout(() => reject(new Error(`handler "${handler.name}" timed out`)), HANDLER_TIMEOUT_MS);
                    }),
                ]).finally(() => clearTimeout(timer));
                await AppDataSource.query(`UPDATE outbox_events SET delivered_handlers = array_append(delivered_handlers, $2::text)
            WHERE event_id = $1 AND NOT ($2::text = ANY(delivered_handlers))`, [event.event_id, handler.name]);
            }
            await AppDataSource.query(`UPDATE outbox_events SET status = 'Processed', processed_at = now(), last_error = NULL WHERE event_id = $1`, [event.event_id]);
        }
        catch (err) {
            console.error("[dispatcher] Handler failed:", err);
            // 3. FAIL: retry later with growing delays (5s, 10s, 20s, 40s, ... capped at 5 min), or give up.
            await AppDataSource.query(`UPDATE outbox_events
            SET last_error = $2,
                status = CASE WHEN attempts >= $3::int THEN 'Dead' ELSE 'Pending' END,
                next_attempt_at = now() + make_interval(secs => LEAST(300, 5 * power(2, attempts - 1)))
          WHERE event_id = $1`, [
                event.event_id,
                (err instanceof Error ? err.message : String(err)).slice(0, 1000),
                MAX_ATTEMPTS,
            ]);
        }
    }
    return claimed.length;
};
let stopped = true;
let loop;
let timer;
let wake;
// Runs dispatchOnce forever (until stopDispatcher). Safe to call twice.
export const startDispatcher = () => {
    if (!stopped)
        return;
    stopped = false;
    loop = (async () => {
        while (!stopped) {
            let claimed = 0;
            try {
                claimed = await dispatchOnce();
            }
            catch (err) {
                console.error("[events] dispatcher error:", err); // e.g. database briefly unreachable: try again
            }
            if (!stopped && claimed < dispatcherConfig.BATCH_SIZE) {
                await new Promise((resolve) => {
                    wake = resolve;
                    timer = setTimeout(resolve, dispatcherConfig.POLL_MS);
                });
            }
        }
    })();
};
// Stops after the current round finishes (so no event is abandoned halfway).
export const stopDispatcher = async () => {
    stopped = true;
    clearTimeout(timer);
    wake?.();
    await loop;
};
