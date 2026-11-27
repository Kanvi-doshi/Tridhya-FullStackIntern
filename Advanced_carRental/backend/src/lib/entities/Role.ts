import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from "typeorm";

import type { Relation } from "typeorm";
import { User } from "./User.js";

@Entity("roles")
export class Role {
  @PrimaryGeneratedColumn({ name: "role_id" })
  role_id!: number;

  @Column({
    type: "varchar",
    length: 50,
    unique: true,
  })
  role_name!: string;

  @OneToMany(() => User, (user) => user.role)
  users!: Relation<User[]>;
}
