import pool from "../db.js";
import { errorHandler } from "../utils/error.js";
import { parseId } from "../utils/validate.js";
import { LISTING_COLUMNS } from "../utils/listingColumns.js";
import { validateListing } from "../utils/validateListing.js";

// The values for $1..$12, in the same order in both INSERT and UPDATE below
const toValues = (listing) => [
  listing.name,
  listing.description,
  listing.address,
  listing.type,
  listing.bedrooms,
  listing.bathrooms,
  listing.regularPrice,
  listing.discountPrice,
  listing.offer,
  listing.parking,
  listing.furnished,
  listing.imageUrls, // a JS array becomes a PostgreSQL text[]
];

// Throws a 404 if the listing doesn't exist and a 403 if it belongs to someone else
const assertOwner = async (listingId, userId) => {
  const { rows } = await pool.query("SELECT user_ref FROM listings WHERE id = $1", [listingId]);
  if (!rows[0]) throw errorHandler(404, "Listing not found");
  if (rows[0].user_ref !== userId) {
    throw errorHandler(403, "You can only change your own listings");
  }
};

export const createListing = async (req, res, next) => {
  try {
    const listing = validateListing(req.body);
    // The owner comes from the verified token, never from the request body
    const { rows } = await pool.query(
      `INSERT INTO listings
         (name, description, address, type, bedrooms, bathrooms,
          regular_price, discount_price, offer, parking, furnished, image_urls, user_ref)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING ${LISTING_COLUMNS}`,
      [...toValues(listing), req.user.id],
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    // 23503 = foreign key violation: the token is valid but that user no longer exists
    if (error.code === "23503") {
      return next(errorHandler(401, "Your account no longer exists"));
    }
    next(error);
  }
};

export const getListing = async (req, res, next) => {
  const listingId = parseId(req.params.id);
  if (!listingId) return next(errorHandler(400, "Invalid listing id"));
  try {
    const { rows } = await pool.query(
      `SELECT ${LISTING_COLUMNS} FROM listings WHERE id = $1`,
      [listingId],
    );
    if (!rows[0]) return next(errorHandler(404, "Listing not found"));
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const updateListing = async (req, res, next) => {
  const listingId = parseId(req.params.id);
  if (!listingId) return next(errorHandler(400, "Invalid listing id"));
  try {
    await assertOwner(listingId, req.user.id);
    const listing = validateListing(req.body);
    // The frontend sends the whole form, so every column is replaced.
    // user_ref is checked again in WHERE, in case ownership changed after the check above.
    const { rows } = await pool.query(
      `UPDATE listings SET
         name = $1, description = $2, address = $3, type = $4,
         bedrooms = $5, bathrooms = $6, regular_price = $7, discount_price = $8,
         offer = $9, parking = $10, furnished = $11, image_urls = $12,
         updated_at = now()
       WHERE id = $13 AND user_ref = $14
       RETURNING ${LISTING_COLUMNS}`,
      [...toValues(listing), listingId, req.user.id],
    );
    if (!rows[0]) return next(errorHandler(404, "Listing not found"));
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const deleteListing = async (req, res, next) => {
  const listingId = parseId(req.params.id);
  if (!listingId) return next(errorHandler(400, "Invalid listing id"));
  try {
    await assertOwner(listingId, req.user.id);
    await pool.query("DELETE FROM listings WHERE id = $1 AND user_ref = $2", [listingId, req.user.id]);
    res.json({ success: true, message: "Listing deleted" });
  } catch (error) {
    next(error);
  }
};

// Only these sort options exist. The key is what the frontend sends, the value is the column.
const SORT_COLUMNS = { createdAt: "created_at", regularPrice: "regular_price" };
const DEFAULT_LIMIT = 9;
const MAX_LIMIT = 50;

// Reads a number from the query string, falls back to a default, and keeps it in range
const toInt = (value, fallback, min, max) => {
  const number = Number.parseInt(value, 10);
  return Number.isNaN(number) ? fallback : Math.min(Math.max(number, min), max);
};

// GET /api/listing/get?searchTerm=&type=&offer=&parking=&furnished=&sort=&order=&limit=&startIndex=
export const getListings = async (req, res, next) => {
  try {
    const { searchTerm, type, offer, parking, furnished, sort, order } = req.query;
    const limit = toInt(req.query.limit, DEFAULT_LIMIT, 1, MAX_LIMIT);
    const startIndex = toInt(req.query.startIndex, 0, 0, Number.MAX_SAFE_INTEGER);

    // Build the WHERE part from only the filters that were sent.
    // Values never go into the SQL text: param() stores them and returns "$1", "$2", ...
    const conditions = [];
    const values = [];
    const param = (value) => {
      values.push(value);
      return `$${values.length}`;
    };

    if (typeof searchTerm === "string" && searchTerm.trim() !== "") {
      // In LIKE patterns, % and _ are wildcards. Escape them so "50%" is searched literally.
      const escaped = searchTerm.trim().replace(/[\\%_]/g, "\\$&");
      conditions.push(`name ILIKE ${param(`%${escaped}%`)}`); // ILIKE ignores upper/lower case
    }
    if (type === "rent" || type === "sale") {
      conditions.push(`type = ${param(type)}`);
    }
    // "true" means "only these". Missing or "false" means "don't filter", so there is no else.
    const flags = { offer, parking, furnished };
    for (const [column, flag] of Object.entries(flags)) {
      if (flag === "true") conditions.push(`${column} = true`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // Column and direction can't be $ parameters, so they are picked from fixed lists
    const sortColumn = Object.hasOwn(SORT_COLUMNS, sort) ? SORT_COLUMNS[sort] : "created_at";
    const direction = order === "asc" ? "ASC" : "DESC";

    // "id" is a tie-breaker: when two rows have the same price, their order is still fixed,
    // so "show more" never repeats or skips a listing.
    const { rows } = await pool.query(
      `SELECT ${LISTING_COLUMNS} FROM listings
       ${where}
       ORDER BY ${sortColumn} ${direction}, id ${direction}
       LIMIT ${param(limit)} OFFSET ${param(startIndex)}`,
      values,
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
};
