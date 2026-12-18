import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  Check,
} from "typeorm";

export enum OutboxStatus {
  PENDING = "Pending", // waiting to be delivered
  PROCESSED = "Processed", // delivered to every listener
  DEAD = "Dead", // gave up after too many failed attempts
}

// The outbox: one row per business event, written in the same transaction as the change
// that caused it. A dispatcher (next step) delivers the rows and marks them Processed.
@Entity("outbox_events")
@Index("IDX_outbox_pending", ["next_attempt_at", "event_id"], {
  where: `"status" = 'Pending'`,
})
@Index("IDX_outbox_aggregate", ["aggregate_type", "aggregate_id"])
@Check("CHK_outbox_status", `"status" IN ('Pending', 'Processed', 'Dead')`)
export class OutboxEvent {
  // bigint: comes back from Postgres as a string. Also the idempotency key for listeners.
  @PrimaryGeneratedColumn("increment", { type: "bigint", name: "event_id" })
  event_id!: string;

  @Column({ type: "varchar", length: 50, name: "event_type" })
  event_type!: string;

  @Column({ type: "varchar", length: 30, name: "aggregate_type" })
  aggregate_type!: string;

  @Column({ type: "int", name: "aggregate_id" })
  aggregate_id!: number;

  @Column({ type: "jsonb" })
  payload!: Record<string, unknown>;

  @Column({ type: "varchar", length: 20, default: OutboxStatus.PENDING })
  status!: OutboxStatus;

  @Column({ type: "int", default: 0 })
  attempts!: number;

  @Column({
    type: "timestamptz",
    name: "next_attempt_at",
    default: () => "now()",
  })
  next_attempt_at!: Date;

  @Column({ type: "text", name: "last_error", nullable: true })
  last_error!: string | null;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  created_at!: Date;

  @Column({ type: "timestamptz", name: "processed_at", nullable: true })
  processed_at!: Date | null;

  @Column({type:"text", array:true, name:"delivered_handlers", default:() => "'{}'" })
  delivered_handlers!:String[];
}
