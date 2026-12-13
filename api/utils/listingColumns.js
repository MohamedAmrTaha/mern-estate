// The database uses snake_case (regular_price) but the frontend expects camelCase (regularPrice).
// "AS" renames each column in the result, so every query returns the shape the frontend wants.
export const LISTING_COLUMNS = `
  id, name, description, address, type, bedrooms, bathrooms,
  regular_price  AS "regularPrice",
  discount_price AS "discountPrice",
  offer, parking, furnished,
  image_urls AS "imageUrls",
  user_ref   AS "userRef",
  created_at AS "createdAt"
`;
