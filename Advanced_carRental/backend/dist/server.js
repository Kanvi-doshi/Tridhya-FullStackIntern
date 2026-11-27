import "reflect-metadata";
import "dotenv/config";
import app from "./app.js";
import { AppDataSource } from "./config/db.js";
const PORT = Number(process.env.PORT || 5000);
const startServer = async () => {
    try {
        await AppDataSource.initialize();
        console.log("PostgreSQL connected successfully!");
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    }
    catch (error) {
        console.error("Database connection failed:", error);
        process.exit(1);
    }
};
startServer();
