import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";

import type { Relation } from "typeorm";
import { User } from "./User.js";

@Entity("refresh_tokens")
@Index("IDX_refresh_tokens_user_id", ["user"])
@Index("UQ_refresh_tokens_hash", ["token_hash"], {
  unique: true,
})
export class RefreshToken {
  @PrimaryGeneratedColumn({ name: "refresh_token_id" })
  refresh_token_id!: number;

  @ManyToOne(() => User, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "user_id" })
  user!: Relation<User>;

  @Column({ type: "varchar", length: 64, name: "token_hash" })
  token_hash!: string;

  @JoinColumn({
    name: "user_id",
    foreignKeyConstraintName: "FK_refresh_tokens_user",
  })
    
  @Column({ type: "timestamptz", name: "expires_at" })
  expires_at!: Date;

  @Column({
    type: "timestamptz",
    nullable: true,
    name: "revoked_at",
  })
  revoked_at!: Date | null;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  created_at!: Date;
}
