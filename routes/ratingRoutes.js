const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const ratingController = require("../controllers/ratingController");

// Get user's all ratings
router.get("/", protect, ratingController.getUserRatings);

// Product ratings
router.get("/product/:productId", ratingController.getProductRatings);
router.post("/product/:productId", protect, ratingController.rateProduct);
router.delete(
  "/product/:productId",
  protect,
  ratingController.deleteProductRating,
);

// Rent ratings
router.get("/rent/:rentId", ratingController.getRentRatings);
router.post("/rent/:rentId", protect, ratingController.rateRent);
router.delete("/rent/:rentId", protect, ratingController.deleteRentRating);

module.exports = router;
