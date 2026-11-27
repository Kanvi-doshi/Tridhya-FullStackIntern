import { Entity, PrimaryColumn, Column } from "typeorm";

// Managed entirely by the AddAuditLogging migration (partitioned table).
// synchronize: false makes TypeORM ignore it in db:generate.
// Use this entity for reading only; rows are written by database triggers.

@Entity("audit_logs", { synchronize: false })
export class AuditLog {
  @PrimaryColumn({ type: "bigint", name: "audit_id" })
  audit_id!: string;

  @PrimaryColumn({ type: "timestamptz", name: "created_at" })
  created_at!: Date;

  @Column({ type: "varchar", length: 50, name: "table_name" })
  table_name!: string;

  @Column({ type: "int", name: "record_id", nullable: true })
  record_id!: number | null;

  @Column({ type: "varchar", length: 10 })
  action!: string;

  @Column({ type: "jsonb", name: "old_data", nullable: true })
  old_data!: Record<string, unknown> | null;

  @Column({ type: "jsonb", name: "new_data", nullable: true })
  new_data!: Record<string, unknown> | null;

  @Column({ type: "int", name: "changed_by", nullable: true })
  changed_by!: number | null;
}
