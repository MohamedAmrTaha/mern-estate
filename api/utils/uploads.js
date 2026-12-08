import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import { errorHandler } from "./error.js";

// Relative to where the server is started (the project root, via `npm run dev`)
export const UPLOAD_DIR = path.resolve("uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
export const MAX_FILES = 6;

// We choose the extension from the MIME type, never from the user's file name
const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) =>
    cb(null, crypto.randomUUID() + EXTENSIONS[file.mimetype]),
});

const fileFilter = (req, file, cb) => {
  if (!EXTENSIONS[file.mimetype]) {
    return cb(errorHandler(400, "Only JPEG, PNG, WebP and GIF images are allowed"));
  }
  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
});

// The first bytes of a file reveal its real type, whatever the browser claimed
const startsWith = (buffer, bytes, offset = 0) =>
  bytes.every((byte, i) => buffer[offset + i] === byte);

export const hasImageSignature = async (filePath) => {
  const handle = await fs.promises.open(filePath, "r");
  try {
    const buffer = Buffer.alloc(12);
    await handle.read(buffer, 0, 12, 0);
    return (
      startsWith(buffer, [0xff, 0xd8, 0xff]) || // JPEG
      startsWith(buffer, [0x89, 0x50, 0x4e, 0x47]) || // PNG
      startsWith(buffer, [0x47, 0x49, 0x46, 0x38]) || // GIF ("GIF8")
      (startsWith(buffer, [0x52, 0x49, 0x46, 0x46]) && // WebP: "RIFF" .... "WEBP"
        startsWith(buffer, [0x57, 0x45, 0x42, 0x50], 8))
    );
  } finally {
    await handle.close();
  }
};
