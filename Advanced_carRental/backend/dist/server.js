import "reflect-metadata";
import "dotenv/config";
import { startDispatcher, stopDispatcher } from "./lib/events/dispatcher.js";
import app from "./app.js";
import { AppDataSource } from "./lib/config/db.js";
const PORT = Number(process.env.PORT || 5000);
const startServer = async () => {
    try {
        await AppDataSource.initialize();
        console.log("PostgreSQL connected successfully!");
        startDispatcher();
        const server = app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
        const shutdown = async () => {
            console.log("shutting the server down");
            server.close(async () => {
                try {
                    await stopDispatcher();
                    if (AppDataSource.isInitialized) {
                        await AppDataSource.destroy();
                    }
                    console.log("server shutdown.");
                    process.exit(0);
                }
                catch (error) {
                    console.error("Error stopping dispatcher[shutdown failed]:", error);
                    process.exit(1);
                }
            });
        };
        process.on("SIGINT", shutdown);
        process.on("SIGTERM", shutdown);
    }
    catch (error) {
        console.error("Database connection failed:", error);
        process.exit(1);
    }
};
startServer();
