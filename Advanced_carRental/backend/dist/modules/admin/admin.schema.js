import { z } from "zod";
export const dashboardQuerySchema = z.object({
    months: z.coerce.number().int().min(1).max(24).default(12), // how many months of revenue
    top: z.coerce.number().int().min(1).max(20).default(5), // how many "most rented" cars
});
