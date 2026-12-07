import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
  Check,
  Index,
} from "typeorm";

import type { Relation } from "typeorm";
import { Rental } from "./Rental.js";

export enum PaymentMethod {
  CASH = "Cash",
  CARD = "Card",
  UPI = "UPI",
}

export enum PaymentStatus {
  PENDING = "Pending",
  COMPLETED = "Completed",
  FAILED = "Failed",
  REFUNDED = "Refunded",
}

@Entity("payments")
@Index("IDX_payments_status_paid_at", ["payment_status", "paid_at"])
@Check("CHK_payments_amount", `"amount" > 0`)
@Check(
  "CHK_payments_paid_at",
  `("payment_status" IN ('Pending', 'Failed')) = ("paid_at" IS NULL)`,
)
  
export class Payment {
  @PrimaryGeneratedColumn({ name: "payment_id" })
  payment_id!: number;

  @OneToOne(() => Rental, (rental) => rental.payment, {
    nullable: false,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "rental_id" })
  rental!: Relation<Rental>;

  @Column({ type: "numeric", precision: 12, scale: 2 })
  amount!: string;

  @Column({
    type: "enum",
    enum: PaymentMethod,
  })
  payment_method!: PaymentMethod;

  @Column({
    type: "enum",
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  payment_status!: PaymentStatus;

  @Column({
    type: "timestamptz",
    nullable: true,
    name: "paid_at",
  })
  paid_at!: Date | null;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  created_at!: Date;
}
