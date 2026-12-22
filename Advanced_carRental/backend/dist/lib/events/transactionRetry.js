import { AppDataSource } from "../config/db.js";
const MAX_RETRIES = 3;
const BASE_DELAY = 100;
const RETRYABLE_ERRORS = ["40P01", "40001"];
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const runWithTransactionRetry = async (callback) => {
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            return await AppDataSource.transaction(callback);
        }
        catch (error) {
            const errorCode = typeof error === "object" && error !== null
                ? (error
                    .driveError?.code ?? error.code)
                : undefined;
            // error?.driverError?.code ?? error?.code;
            if (!RETRYABLE_ERRORS.includes(errorCode ?? "") ||
                attempt === MAX_RETRIES) {
                throw error;
            }
            const backoff = BASE_DELAY * 2 ** (attempt - 1);
            const jitter = Math.floor(Math.random() * BASE_DELAY);
            await delay(backoff + jitter);
        }
    }
    throw new Error("Transaction failed after maximum retries");
};
