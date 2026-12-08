import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import pool from "../db.js";
import { errorHandler } from "../utils/error.js";
import { isFilled } from "../utils/validate.js";
import { COOKIE_NAME, cookieOptions } from "../utils/cookie.js";

const DEFAULT_PHOTO =
  "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541";
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

// Creates the login cookie and sends the user back WITHOUT the password hash.
const sendUser = (res, user) => {
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  const { password, ...publicUser } = user;
  res
    .cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SEVEN_DAYS })
    .status(200)
    .json(publicUser);
};

export const signup = async (req, res, next) => {
  const { username, email, password } = req.body ?? {};
  if (![username, email, password].every(isFilled)) {
    return next(errorHandler(400, "Username, email and password are required"));
  }
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (username, email, password) VALUES ($1, $2, $3)",
      [username.trim(), email.trim().toLowerCase(), hashedPassword],
    );
    res
      .status(201)
      .json({ success: true, message: "User registered successfully" });
  } catch (error) {
    if (error.code === "23505") {
      return next(errorHandler(409, "This email is already registered"));
    }
    next(error);
  }
};

export const signin = async (req, res, next) => {
  const { email, password } = req.body ?? {};
  if (!isFilled(email) || !isFilled(password)) {
    return next(errorHandler(400, "Email and password are required"));
  }
  try {
    const { rows } = await pool.query(
      "SELECT id, username, email, password, photo FROM users WHERE email = $1",
      [email.trim().toLowerCase()],
    );
    const user = rows[0];
    // One message for both cases, so attackers can't discover which emails exist
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return next(errorHandler(401, "Invalid credentials"));
    }
    sendUser(res, user);
  } catch (error) {
    next(error);
  }
};

// Asks Google (through Firebase) whether this token is real, and who it belongs to.
const verifyGoogleToken = async (idToken) => {
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    },
  );
  if (!response.ok) return null;
  const data = await response.json();
  return data.users?.[0] ?? null;
};

export const google = async (req, res, next) => {
  const { idToken } = req.body ?? {};
  if (!isFilled(idToken)) {
    return next(errorHandler(400, "Google token is required"));
  }
  try {
    const info = await verifyGoogleToken(idToken);
    if (!info?.email || !info.emailVerified) {
      return next(errorHandler(401, "Google sign-in could not be verified"));
    }
    const email = info.email.toLowerCase();

    const found = await pool.query(
      "SELECT id, username, email, password, photo FROM users WHERE email = $1",
      [email],
    );
    let user = found.rows[0];

    if (!user) {
      // Google users never type a password, but the column is required, so store a random one
      const randomPassword = await bcrypt.hash(
        crypto.randomBytes(16).toString("hex"),
        10,
      );
      const inserted = await pool.query(
        `INSERT INTO users (username, email, password, photo)
         VALUES ($1, $2, $3, $4)
         RETURNING id, username, email, password, photo`,
        [
          info.displayName || email.split("@")[0],
          email,
          randomPassword,
          info.photoUrl || DEFAULT_PHOTO,
        ],
      );
      user = inserted.rows[0];
    }
    sendUser(res, user);
  } catch (error) {
    next(error);
  }
};

export const signout = (req, res) => {
  res
    .clearCookie(COOKIE_NAME, cookieOptions())
    .json({ success: true, message: "Signed out successfully" });
};