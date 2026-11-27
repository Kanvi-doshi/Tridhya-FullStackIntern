import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGinIndex1795157454693 implements MigrationInterface {
    name = 'AddGinIndex1795157454693'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "roles" ("role_id" SERIAL NOT NULL, "role_name" character varying(50) NOT NULL, CONSTRAINT "UQ_ac35f51a0f17e3e1fe121126039" UNIQUE ("role_name"), CONSTRAINT "PK_09f4c8130b54f35925588a37b6a" PRIMARY KEY ("role_id"))`);
        await queryRunner.query(`CREATE TABLE "users" ("user_id" SERIAL NOT NULL, "first_name" character varying(100) NOT NULL, "last_name" character varying(100) NOT NULL, "email" character varying(150) NOT NULL, "password" character varying(255) NOT NULL, "phone" character varying(20) NOT NULL, "role_id" integer NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_96aac72f1574b88752e9fb00089" PRIMARY KEY ("user_id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_users_email" ON "users"  ("email") WHERE "deleted_at" IS NULL`);
        await queryRunner.query(`CREATE TYPE "public"."payments_payment_method_enum" AS ENUM('Cash', 'Card', 'UPI')`);
        await queryRunner.query(`CREATE TYPE "public"."payments_payment_status_enum" AS ENUM('Pending', 'Completed', 'Failed')`);
        await queryRunner.query(`CREATE TABLE "payments" ("payment_id" SERIAL NOT NULL, "amount" numeric(12,2) NOT NULL, "payment_method" "public"."payments_payment_method_enum" NOT NULL, "payment_status" "public"."payments_payment_status_enum" NOT NULL DEFAULT 'Pending', "paid_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "rental_id" integer NOT NULL, CONSTRAINT "REL_a1ab150354cb67a7de7630412a" UNIQUE ("rental_id"), CONSTRAINT "PK_8866a3cfff96b8e17c2b204aae0" PRIMARY KEY ("payment_id"))`);
        await queryRunner.query(`CREATE TYPE "public"."rentals_status_enum" AS ENUM('Pending', 'Confirmed', 'Active', 'Completed', 'Cancelled')`);
        await queryRunner.query(`CREATE TABLE "rentals" ("rental_id" SERIAL NOT NULL, "start_date" date NOT NULL, "end_date" date NOT NULL, "total_amount" numeric(12,2) NOT NULL, "status" "public"."rentals_status_enum" NOT NULL DEFAULT 'Pending', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" integer NOT NULL, "car_id" integer NOT NULL, CONSTRAINT "PK_9ceff8cf58c6fab2551a44cf9b2" PRIMARY KEY ("rental_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_rentals_car_status_dates" ON "rentals"  ("car_id", "status", "start_date", "end_date") `);
        await queryRunner.query(`CREATE INDEX "IDX_rentals_user_id" ON "rentals"  ("user_id") `);
        await queryRunner.query(`CREATE TYPE "public"."cars_status_enum" AS ENUM('Available', 'Rented', 'Maintenance')`);
        await queryRunner.query(`CREATE TABLE "cars" ("car_id" SERIAL NOT NULL, "brand" character varying(100) NOT NULL, "model" character varying(100) NOT NULL, "year" smallint NOT NULL, "registration_number" character varying(30) NOT NULL, "daily_rate" numeric(10,2) NOT NULL, "status" "public"."cars_status_enum" NOT NULL DEFAULT 'Available', "specifications" jsonb NOT NULL DEFAULT '{}'::jsonb, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_04ff4e14175e8eba19974f58ac8" PRIMARY KEY ("car_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_cars_status" ON "cars"  ("status") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_cars_registration" ON "cars"  ("registration_number") WHERE "deleted_at" IS NULL`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_a2cecd1a3531c0b041e29ba46e1" FOREIGN KEY ("role_id") REFERENCES "roles"("role_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_a1ab150354cb67a7de7630412aa" FOREIGN KEY ("rental_id") REFERENCES "rentals"("rental_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rentals" ADD CONSTRAINT "FK_b13ac8580bd6a011f47a476fbad" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rentals" ADD CONSTRAINT "FK_243d136cb7fd3e65b4630fe6bf9" FOREIGN KEY ("car_id") REFERENCES "cars"("car_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "rentals" DROP CONSTRAINT "FK_243d136cb7fd3e65b4630fe6bf9"`);
        await queryRunner.query(`ALTER TABLE "rentals" DROP CONSTRAINT "FK_b13ac8580bd6a011f47a476fbad"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_a1ab150354cb67a7de7630412aa"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_a2cecd1a3531c0b041e29ba46e1"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_cars_registration"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cars_status"`);
        await queryRunner.query(`DROP TABLE "cars"`);
        await queryRunner.query(`DROP TYPE "public"."cars_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_rentals_user_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_rentals_car_status_dates"`);
        await queryRunner.query(`DROP TABLE "rentals"`);
        await queryRunner.query(`DROP TYPE "public"."rentals_status_enum"`);
        await queryRunner.query(`DROP TABLE "payments"`);
        await queryRunner.query(`DROP TYPE "public"."payments_payment_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."payments_payment_method_enum"`);
        await queryRunner.query(`DROP INDEX "public"."idx_users_email"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TABLE "roles"`);
    }

}
