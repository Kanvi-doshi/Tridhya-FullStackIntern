import { AppDataSource } from "../config/db.js";
import type { EntityManager } from "typeorm";

const MAX_RETRIES = 3;
const BASE_DELAY = 100;

const RETRYABLE_ERRORS = ["40P01", "40001"];

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const runWithTransactionRetry = async <T>(
  callback: (em: EntityManager) => Promise<T>,
): Promise<T> => {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await AppDataSource.transaction(callback);
    } catch (error: unknown) {
      const errorCode =
        typeof error === "object" && error !== null
          ? ((error as { driveError?: { code: string }; code?: string })
              .driveError?.code ?? (error as { code: string }).code)
          : undefined;

      // error?.driverError?.code ?? error?.code;

      if (
        !RETRYABLE_ERRORS.includes(errorCode ?? "") ||
        attempt === MAX_RETRIES
      ) {
        throw error;
      }

      const backoff = BASE_DELAY * 2 ** (attempt - 1);
      const jitter = Math.floor(Math.random() * BASE_DELAY);

      await delay(backoff + jitter);
    }
  }

  throw new Error("Transaction failed after maximum retries");
};
