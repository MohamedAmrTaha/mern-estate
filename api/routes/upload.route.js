import express from "express";
import fs from "fs";
import { verifyToken } from "../utils/verifyToken.js";
import { upload, MAX_FILES, hasImageSignature } from "../utils/uploads.js";
import { errorHandler } from "../utils/error.js";

const router = express.Router();

const removeFiles = (files) =>
  Promise.all(files.map((file) => fs.promises.unlink(file.path).catch(() => {})));

// verifyToken runs first, so people who are not signed in cannot write to the disk
router.post("/", verifyToken, upload.array("images", MAX_FILES), async (req, res, next) => {
  const files = req.files ?? [];
  if (files.length === 0) {
    return next(errorHandler(400, "No images were uploaded"));
  }
  try {
    const checks = await Promise.all(files.map((file) => hasImageSignature(file.path)));
    if (checks.includes(false)) {
      await removeFiles(files);
      return next(errorHandler(400, "One of the files is not a real image"));
    }
    res.status(201).json({ urls: files.map((file) => `/uploads/${file.filename}`) });
  } catch (error) {
    await removeFiles(files);
    next(error);
  }
});

export default router;
