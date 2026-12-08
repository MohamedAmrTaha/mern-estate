import jwt from "jsonwebtoken";
import { errorHandler } from "./error.js";
import { COOKIE_NAME } from "./cookie.js";

export const verifyToken = (req, res, next) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
        return next(errorHandler(401, "Access token is missing"));
    }
    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return next(errorHandler(401, "Invalid or expired access token"));
    }
    req.user = { id: decoded.id };
    next();
};
