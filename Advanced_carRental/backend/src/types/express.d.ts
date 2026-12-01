import type { AuthUser } from "../../lib/middleware/auth.middleware.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
