import { errorHandler } from "./error.js";
import { isFilled } from "./validate.js";

export const MAX_IMAGES = 6;

// Only images that our own upload route created: "/uploads/<uuid>.png".
// Without this, a user could store any URL (or text) and it would end up in other people's pages.
const IMAGE_URL = /^\/uploads\/[\w-]+\.(jpg|png|webp|gif)$/;

const isIntBetween = (value, min, max) =>
  Number.isInteger(value) && value >= min && value <= max;

// Checks the request body and returns a clean listing, or throws a 400 error.
// The database also has CHECK rules, but this gives the user a clear message.
export const validateListing = (body) => {
  const {
    name, description, address, type,
    bedrooms, bathrooms, regularPrice, discountPrice,
    offer, parking, furnished, imageUrls,
  } = body ?? {};

  if (!isFilled(name) || name.trim().length < 10 || name.trim().length > 62) {
    throw errorHandler(400, "Name must be between 10 and 62 characters");
  }
  if (!isFilled(description)) throw errorHandler(400, "Description is required");
  if (!isFilled(address)) throw errorHandler(400, "Address is required");
  if (!["rent", "sale"].includes(type)) {
    throw errorHandler(400, 'Type must be "rent" or "sale"');
  }
  if (!isIntBetween(bedrooms, 1, 10)) throw errorHandler(400, "Bedrooms must be between 1 and 10");
  if (!isIntBetween(bathrooms, 1, 10)) throw errorHandler(400, "Bathrooms must be between 1 and 10");
  if (!isIntBetween(regularPrice, 50, 10_000_000)) {
    throw errorHandler(400, "Regular price must be between 50 and 10,000,000");
  }
  if ([offer, parking, furnished].some((flag) => typeof flag !== "boolean")) {
    throw errorHandler(400, "Offer, parking and furnished must be true or false");
  }
  if (offer && !isIntBetween(discountPrice, 0, regularPrice - 1)) {
    throw errorHandler(400, "Discount price must be lower than the regular price");
  }
  if (
    !Array.isArray(imageUrls) ||
    imageUrls.length < 1 ||
    imageUrls.length > MAX_IMAGES ||
    !imageUrls.every((url) => typeof url === "string" && IMAGE_URL.test(url))
  ) {
    throw errorHandler(400, `Provide between 1 and ${MAX_IMAGES} uploaded images`);
  }

  return {
    name: name.trim(),
    description: description.trim(),
    address: address.trim(),
    type,
    bedrooms,
    bathrooms,
    regularPrice,
    discountPrice: offer ? discountPrice : 0, // no offer means no discount
    offer,
    parking,
    furnished,
    imageUrls,
  };
};
