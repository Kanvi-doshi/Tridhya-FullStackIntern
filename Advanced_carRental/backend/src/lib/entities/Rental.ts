import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
  JoinColumn,
  Index,
  Check,
  Exclusion,
} from "typeorm";

import type { Relation } from "typeorm";
import { User } from "./User.js";
import { Car } from "./Car.js";
import { Payment } from "./Payments.js";

export enum RentalStatus {
  PENDING = "Pending",
  CONFIRMED = "Confirmed",
  ACTIVE = "Active",
  COMPLETED = "Completed",
  CANCELLED = "Cancelled",
}

@Entity("rentals")
@Index("IDX_rentals_user_id", ["user"])
@Index("IDX_rentals_car_status_dates", [
  "car",
  "status",
  "start_date",
  "end_date",
])
@Check("CHK_rentals_dates", `"end_date" >= "start_date"`)
@Check("CHK_rentals_total_amount", `"total_amount" >= 0`)
  
@Exclusion(
  "EXCL_rentals_no_overlap",
  `USING gist ("car_id" WITH =, daterange("start_date", "end_date", '[]') WITH &&) WHERE ("status" IN ('Pending', 'Confirmed', 'Active'))`,
)
export class Rental {
  @PrimaryGeneratedColumn({ name: "rental_id" })
  rental_id!: number;

  @ManyToOne(() => User, (user) => user.rentals, {
    nullable: false,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "user_id" })
  user!: Relation<User>;

  @ManyToOne(() => Car, (car) => car.rentals, {
    nullable: false,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "car_id" })
  car!: Relation<Car>;

  @Column({ type: "date", name: "start_date" })
  start_date!: string;

  @Column({ type: "date", name: "end_date" })
  end_date!: string;

  @Column({ type: "numeric", precision: 12, scale: 2 })
  total_amount!: string;

  @Column({
    type: "enum",
    enum: RentalStatus,
    default: RentalStatus.PENDING,
  })
  status!: RentalStatus;

  @OneToOne(() => Payment, (payment) => payment.rental)
  payment!: Relation<Payment>;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz", name: "updated_at" })
  updated_at!: Date;
}
