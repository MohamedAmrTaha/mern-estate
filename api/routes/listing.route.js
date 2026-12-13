import express from "express";
import {
  createListing,
  getListing,
  getListings,
  updateListing,
  deleteListing,
} from "../controllers/listing.controller.js";
import { verifyToken } from "../utils/verifyToken.js";

const router = express.Router();

router.post("/create", verifyToken, createListing);
router.post("/update/:id", verifyToken, updateListing);
router.delete("/delete/:id", verifyToken, deleteListing);
router.get("/get/:id", getListing); // public: anyone can view a listing
router.get("/get", getListings); // public: search and filter listings

export default router;
