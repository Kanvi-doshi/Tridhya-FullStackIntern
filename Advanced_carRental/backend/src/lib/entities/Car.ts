import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
  Index,
  Check,
  VersionColumn,
} from "typeorm";

import type { Relation } from "typeorm";
import { Rental } from "./Rental.js";

export enum CarStatus {
  AVAILABLE = "Available",
  RENTED = "Rented",
  MAINTENANCE = "Maintenance",
}

@Entity("cars")
@Index("UQ_cars_registration", ["registration_number"], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index("IDX_cars_status", ["status"])
@Index("IDX_cars_specifications", ["specifications"], { type: "gin" })
@Index("IDX_cars_brand", ["brand"])
@Index("IDX_cars_daily_rate", ["daily_rate"])
@Check("CHK_cars_daily_rate", `"daily_rate" > 0`)
@Check("CHK_cars_year", `"year" BETWEEN 1886 AND 2100`)
export class Car {
  @PrimaryGeneratedColumn({ name: "car_id" })
  car_id!: number;

  @Column({ type: "varchar", length: 100 })
  brand!: string;

  @Column({ type: "varchar", length: 100 })
  model!: string;

  @Column({ type: "smallint" })
  year!: number;

  @Column({ type: "varchar", length: 500, name: "image_url", nullable: true })
  image_url!: string | null;

  @Column({
    type: "varchar",
    length: 30,
    name: "registration_number",
  })
  registration_number!: string;

  @Column({ type: "numeric", precision: 10, scale: 2 })
  daily_rate!: string;

  @Column({
    type: "enum",
    enum: CarStatus,
    default: CarStatus.AVAILABLE,
  })
  status!: CarStatus;

  @Column({
    type: "jsonb",
    default: () => "'{}'::jsonb",
  })
  specifications!: Record<string, unknown>;

  @OneToMany(() => Rental, (rental) => rental.car)
  rentals!: Relation<Rental[]>;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz", name: "updated_at" })
  updated_at!: Date;

  @VersionColumn({ name: "version", default: 1 })
  version!: number;

  @DeleteDateColumn({
    type: "timestamptz",
    name: "deleted_at",
    nullable: true,
  })
  deleted_at!: Date | null;
}
