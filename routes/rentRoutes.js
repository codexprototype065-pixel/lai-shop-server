const express = require("express");
const router = express.Router();
const {
  getRentItems,
  getRentItemById,
  createRentItem,
  updateRentItem,
  deleteRentItem,
  getRentItemsByCategory,
  updateRentAvailability,
} = require("../controllers/rentController");

// Public routes
router.get("/", getRentItems);
router.get("/category/:categoryId", getRentItemsByCategory);
router.get("/:id", getRentItemById);

// Private routes (admin only - add authentication middleware later)
router.post("/", createRentItem);
router.put("/:id", updateRentItem);
router.patch("/:id/availability", updateRentAvailability);
router.delete("/:id", deleteRentItem);

module.exports = router;
