import express from "express";
import pool from "./db.js";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import uploadRouter from "./routes/upload.route.js";
import listingRouter from "./routes/listing.route.js";
import multer from "multer";
import { UPLOAD_DIR, MAX_FILES } from "./utils/uploads.js";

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
app.use("/api/upload", uploadRouter);
app.use("/api/listing", listingRouter);
// Makes the saved images downloadable at /uploads/<file name>
app.use("/uploads", express.static(UPLOAD_DIR));

const multerMessages = {
  LIMIT_FILE_SIZE: "Each image must be smaller than 2 MB",
  LIMIT_FILE_COUNT: `You can upload at most ${MAX_FILES} images`,
  LIMIT_UNEXPECTED_FILE: `You can upload at most ${MAX_FILES} images, in the "images" field`,
};

app.use((err, req, res, next) => {
  let statusCode = err.status || 500;
  let message = err.message || "Internal Server Error";
  if (err instanceof multer.MulterError) {
    statusCode = 400;
    message = multerMessages[err.code] || message;
  }
  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
  });
});

app.listen(3000, () => {
  console.log("API server is running on http://localhost:3000");
});
