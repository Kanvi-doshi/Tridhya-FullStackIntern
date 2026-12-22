import "reflect-metadata";
import "dotenv/config";
import { DataSource } from "typeorm";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AuditUserSubscriber } from "../audit/audit-user.subscriber.js";
const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);
export const AppDataSource = new DataSource({
    type: "postgres",
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    synchronize: false,
    poolSize: Number(process.env.DB_POOL_SIZE || 10),
    connectTimeoutMS: 5000, // give up if no connection in 5s
    extra: {
        idleTimeoutMillis: 30_000, // close connections idle for 30s
        statement_timeout: 15_000, // kill queries running over 15s
        idle_in_transaction_session_timeout: 10_000, // kill transactions left open and idle
        application_name: "car-rental-api", // shows up in pg_stat_activity
    },
    logging: process.env.DB_LOGGING === "true", // for the query to be printed in the terminal
    subscribers: [AuditUserSubscriber],
    entities: [path.join(currentDirectory, "../entities/**/*.{ts,js}")],
    migrations: [path.join(currentDirectory, "../../migrations/**/*.{ts,js}")],
    migrationsRun: false, // migrationsRun: false controls whether database migrations execute automatically when your application starts.
});
