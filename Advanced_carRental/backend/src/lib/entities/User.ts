import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from "typeorm";

import type { Relation } from "typeorm";
import { Rental } from "./Rental.js";
import { Role } from "./Role.js";

@Entity("users")
@Index("idx_users_email", ["email"], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index("UQ_users_reset_token_hash", ["reset_token_hash"], {
  unique: true,
  where: '"reset_token_hash" IS NOT NULL',
})
export class User {
  @PrimaryGeneratedColumn({ name: "user_id" })
  user_id!: number;

  @Column({ type: "varchar", length: 100 })
  first_name!: string;

  @Column({ type: "varchar", length: 100 })
  last_name!: string;

  @Column({ type: "varchar", length: 150 })
  email!: string;

  @Column({ type: "varchar", length: 255, select: false })
  password!: string;

  @Column({
    type: "varchar",
    length: 64,
    name: "reset_token_hash",
    nullable: true,
    select: false,
  })
  reset_token_hash!: string | null;

  @Column({
    type: "timestamptz",
    name: "reset_token_expires_at",
    nullable: true,
    select: false,
  })
  reset_token_expires_at!: Date | null;

  @Column({ type: "varchar", length: 20 })
  phone!: string;

  @Column({ type: "int", name: "role_id" })
  role_id!: number;

  @ManyToOne(() => Role, (role) => role.users, {
    nullable: false,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "role_id" })
  role!: Relation<Role>;

  @OneToMany(() => Rental, (rental) => rental.user)
  rentals!: Relation<Rental[]>;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz", name: "updated_at" })
  updated_at!: Date;

  @DeleteDateColumn({
    type: "timestamptz",
    name: "deleted_at",
    nullable: true,
  })
  deleted_at!: Date | null;
}
