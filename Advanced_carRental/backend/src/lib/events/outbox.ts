import type { EntityManager } from "typeorm";

// Every event the system can emit, and which kind of row it is about.
export const EVENTS = {
  RentalCreated: "Rental",
  RentalConfirmed: "Rental",
  PaymentCreated: "Payment",
  PaymentCompleted: "Payment",
  PaymentFailed: "Payment",
  PaymentRefunded: "Payment",
  RentalCancelled: "Rental",
} as const;
export type EventType = keyof typeof EVENTS;

// What an event carries-> ids and plain values only (no names, emails or passwords;
//  listeners-> look those up when they need them).
//  The database builds it from the row as it stands inside the caller's transaction, so the payload always matches the change being committed.
const SNAPSHOT = {
  Rental: `SELECT jsonb_build_object(
      'rental_id', r.rental_id, 'user_id', r.user_id, 'car_id', r.car_id,
      'start_date', r.start_date, 'end_date', r.end_date,
      'total_amount', r.total_amount::text, 'status', r.status::text)
    FROM rentals r WHERE r.rental_id = $3::int`,
  Payment: `SELECT jsonb_build_object(
      'payment_id', p.payment_id, 'rental_id', p.rental_id, 'user_id', r.user_id,
      'amount', p.amount::text, 'payment_method', p.payment_method::text,
      'payment_status', p.payment_status::text, 'paid_at', p.paid_at)
    FROM payments p JOIN rentals r ON r.rental_id = p.rental_id
    WHERE p.payment_id = $3::int`,
};

// Writes an event using the caller's transaction manager (`em`), so the event is committed or
// rolled back together with the change that caused it. Call it AFTER saving that change.
export const emitEvent = async (
  em: EntityManager,
  type: EventType,
  aggregate_id: number,
) => {
  const aggregate = EVENTS[type];
  await em.query(
    `INSERT INTO outbox_events (event_type, aggregate_type, aggregate_id, payload)
     SELECT $1::varchar, $2::varchar, $3::int, (${SNAPSHOT[aggregate]})`,
    [type, aggregate, aggregate_id],
  );
};

//handler receives:1 row of the outbox.
export type OutboxMessage = {
  event_id: string; // unique per event and use it to make a handler idempotent
  event_type: EventType;
  aggregate_type: string;
  aggregate_id: number;
  payload: Record<string, any>;
  attempts: number;
  delivered_handlers: string[]; // handlers that already finished this event
};

// A handler is one reaction to an event (send an email, write a notification, ...).
// Delivery is "at least once": after a crash a handler can occasionally run twice for the
// same event, so make handlers safe to repeat (for example, key any row they create by event_id).
export type EventHandler = {
  name: string;
  run: (event: OutboxMessage) => Promise<void>;
};

const logEvent: EventHandler = {
  name: "log",
  async run(e) {
    // console.log(
    //   `[events] #${e.event_id} ${e.event_type} ${JSON.stringify(e.payload)}`,
    // );
  },
};

// Which handlers react to which event. Notification handlers get added here in the next step.
// An event with no handlers is simply marked Processed.
export const HANDLERS: Partial<Record<EventType, EventHandler[]>> = {
  RentalCreated: [logEvent],
  RentalConfirmed: [logEvent],
  PaymentCreated: [logEvent],
  PaymentCompleted: [logEvent],
  PaymentFailed: [logEvent],
  PaymentRefunded: [logEvent],
  RentalCancelled: [logEvent],
};
