const express = require("express");
const router = express.Router();
const passport = require("passport");
const { protect, admin } = require("../middleware/auth"); // ✅ Use 'admin' not 'protectAdmin'
const {
  googleAuth,
  getMe,
  googleLogin,
  logout,
  getPurchaseHistory,
} = require("../controllers/authController");

// Google OAuth routes
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] }),
);

router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/auth/error" }),
  googleAuth,
);

// Custom Google login (for mobile/SPA)
router.post("/google", googleLogin);

// Get current user
router.get("/me", protect, getMe);

// Logout
router.post("/logout", protect, logout);

// Purchase history
router.get("/purchase-history", protect, getPurchaseHistory);

module.exports = router;
