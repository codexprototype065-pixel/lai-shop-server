// routes/adminRoutes.js
const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/auth");
const {
  getUsers,
  getUserStats,
  getUserById,
  updateUserStatus,
  deleteUser,
} = require("../controllers/authController");
const {
  adminLogin,
  getAdminProfile,
  setupAdmin,
  getAllAdmins,
  updateAdmin,
  deleteAdmin,
  changePassword,
  getAdminStats,
  createAdmin,
} = require("../controllers/adminController");
const { protectAdmin, authorizeAdmin } = require("../middleware/adminAuth");

// Admin auth routes
router.post("/setup", setupAdmin);
router.post("/login", adminLogin);
router.get("/me", protectAdmin, getAdminProfile);
router.put("/change-password", protectAdmin, changePassword);

// Super Admin only routes
router.get("/all", protectAdmin, authorizeAdmin("super_admin"), getAllAdmins);
router.put("/:id", protectAdmin, authorizeAdmin("super_admin"), updateAdmin);
router.delete("/:id", protectAdmin, authorizeAdmin("super_admin"), deleteAdmin);
router.get(
  "/stats",
  protectAdmin,
  authorizeAdmin("super_admin"),
  getAdminStats,
);
router.post(
  "/create",
  protectAdmin,
  authorizeAdmin("super_admin"),
  createAdmin,
);

// ✅ ADD USER MANAGEMENT ROUTES HERE
router.get(
  "/users",
  protectAdmin,
  authorizeAdmin("super_admin", "admin"),
  getUsers,
);
router.get(
  "/users/stats",
  protectAdmin,
  authorizeAdmin("super_admin", "admin"),
  getUserStats,
);
router.get(
  "/users/:id",
  protectAdmin,
  authorizeAdmin("super_admin", "admin"),
  getUserById,
);
router.put(
  "/users/:id/status",
  protectAdmin,
  authorizeAdmin("super_admin", "admin"),
  updateUserStatus,
);
router.delete(
  "/users/:id",
  protectAdmin,
  authorizeAdmin("super_admin", "admin"),
  deleteUser,
);

module.exports = router;
