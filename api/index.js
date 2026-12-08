import express from "express";
import pool from "./db.js";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cookieParser());
pool
  .query("SELECT NOW()")
  .then((result) =>
    console.log("Connected to PostgreSQL at", result.rows[0].now),
  )
  .catch((err) => console.error("PostgreSQL connection error:", err.message));
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use((err, req, res, next) => {
  const statusCode = err.status || 500;
  const message = err.message || "Internal Server Error";
  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
  });
});

app.listen(3000, () => {
  console.log("API server is running on http://localhost:3000");
});
