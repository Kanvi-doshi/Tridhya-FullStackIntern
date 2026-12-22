import { ZodError } from "zod";
export const notFound = (_req, res) => {
    res.status(404).json({ success: false, message: "Route not found" });
};
export const errorHandler = (err, _req, res, _next) => {
    if (err instanceof ZodError) {
        res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: err.issues.map((i) => ({
                field: i.path.join("."),
                message: i.message,
            })),
        });
        return;
    }
    if (err?.code === "23505") {
        res
            .status(409)
            .json({
            success: false,
            message: "A record with these details already exists",
        });
        return;
    }
    if (err?.code === "23P01") {
        res
            .status(409)
            .json({
            success: false,
            message: "Car is already booked for these dates",
        });
        return;
    }
    const status = typeof err?.statusCode === "number" ? err.statusCode : 500;
    if (status >= 500)
        console.error(err);
    res.status(status).json({
        success: false,
        message: status >= 500 ? "Internal server error" : err.message,
    });
};
