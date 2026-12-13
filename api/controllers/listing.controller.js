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
