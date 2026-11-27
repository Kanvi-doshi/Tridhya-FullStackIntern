import express from "express";
import cors from "cors";
const app = express();
app.use(cors());
app.use(express.json());
app.get("/", (req, res) => {
    res.status(200).json({
        message: "Car Rental API is running",
    });
});
export default app;
