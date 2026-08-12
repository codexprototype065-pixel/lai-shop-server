const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const {
  addProductFavorite,
  addRentFavorite,
  getFavorites,
  checkProductFavorite,
} = require("../controllers/favoritesController");

// Get all favorites
router.get("/", protect, getFavorites);

// Product favorites - note: the order matters, check product check route before the parameter route
router.get("/product/:productId/check", protect, checkProductFavorite);
router.post("/product/:productId", protect, addProductFavorite);

// Rent favorites
router.post("/rent/:rentId", protect, addRentFavorite);

module.exports = router;
