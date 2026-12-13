import bcrypt from "bcryptjs";
import pool from "../db.js";
import { errorHandler } from "../utils/error.js";
import { isFilled, parseId } from "../utils/validate.js";
import { COOKIE_NAME, cookieOptions } from "../utils/cookie.js";
import { LISTING_COLUMNS } from "../utils/listingColumns.js";

// Any signed-in user can view another user's public info (used by "Contact landlord")
export const getUser = async (req, res, next) => {
  const userId = parseId(req.params.id);
  if (!userId) {
    return next(errorHandler(400, "Invalid user id"));
  }
  try {
    const user = await pool.query(
      "SELECT id, username, email, photo FROM users WHERE id = $1",
      [userId],
    );
    if (!user.rows[0]) {
      return next(errorHandler(404, "User not found"));
    }
    res.json(user.rows[0]);
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  const userId = req.user.id;
  const paramId = parseId(req.params.id);
  if (userId !== paramId) {
    return next(errorHandler(403, "You are not authorized to update this user"));
  }
  const { username, email, password, photo } = req.body ?? {};

  // The profile page sends only the fields that changed
  const updates = {};
  if (isFilled(username)) updates.username = username.trim();
  if (isFilled(email)) updates.email = email.trim().toLowerCase();
  if (isFilled(photo)) updates.photo = photo;

  try {
    if (isFilled(password)) updates.password = await bcrypt.hash(password, 10);

    const columns = Object.keys(updates);
    if (columns.length === 0) {
      return next(errorHandler(400, "Nothing to update"));
    }
    // Column names come from our own list above, never from the request, so this is safe
    const setClause = columns.map((column, i) => `${column} = $${i + 1}`).join(", ");
    const values = [...Object.values(updates), userId];

    const updatedUser = await pool.query(
      `UPDATE users SET ${setClause}, updated_at = now()
       WHERE id = $${values.length}
       RETURNING id, username, email, photo`,
      values,
    );
    if (!updatedUser.rows[0]) {
      return next(errorHandler(404, "User not found"));
    }
    res.json(updatedUser.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      return next(errorHandler(409, "This email is already registered"));
    }
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  const userId = req.user.id;
  const paramId = parseId(req.params.id);
  if (userId !== paramId) {
    return next(errorHandler(403, "You are not authorized to delete this user"));
  }
  try {
    // ON DELETE CASCADE in schema.sql removes this user's listings too
    const result = await pool.query("DELETE FROM users WHERE id = $1", [userId]);
    if (result.rowCount === 0) {
      return next(errorHandler(404, "User not found"));
    }
    res
      .clearCookie(COOKIE_NAME, cookieOptions())
      .json({ success: true, message: "Account deleted" });
  } catch (error) {
    next(error);
  }
};

// The listings of one user, newest first (shown on the Profile page)
export const getUserListings = async (req, res, next) => {
  const paramId = parseId(req.params.id);
  if (req.user.id !== paramId) {
    return next(errorHandler(403, "You can only view your own listings here"));
  }
  try {
    const { rows } = await pool.query(
      `SELECT ${LISTING_COLUMNS} FROM listings WHERE user_ref = $1 ORDER BY created_at DESC`,
      [paramId],
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
};
