import "reflect-metadata";
import "dotenv/config";
import { DataSource } from "typeorm";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
    logging: process.env.DB_LOGGING === "true",
    entities: [path.join(currentDirectory, "../entities/**/*.{ts,js}")],
    migrations: [path.join(currentDirectory, "../migrations/**/*.{ts,js}")],
    migrationsRun: false,
});
