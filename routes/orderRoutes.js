const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const { protectAdmin } = require("../middleware/adminAuth");
const {
  createOrder,
  getMyOrders,
  getOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
  getOrderStats,
  getOrdersForAdmin,
} = require("../controllers/orderController");

// User routes
router.post("/", protect, createOrder);
router.get("/my-orders", protect, getMyOrders);
router.get("/:id", protect, getOrderById);

// Admin routes - use admin auth
router.get("/", protectAdmin, getOrdersForAdmin);
router.get("/stats", protectAdmin, getOrderStats);
router.put("/:id/status", protectAdmin, updateOrderStatus);
router.delete("/:id", protectAdmin, deleteOrder);

module.exports = router;
