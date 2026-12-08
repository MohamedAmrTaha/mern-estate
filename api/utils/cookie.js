export const COOKIE_NAME = "access_token";

// A function, not a constant: process.env must be read after dotenv has loaded .env
export const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
});
