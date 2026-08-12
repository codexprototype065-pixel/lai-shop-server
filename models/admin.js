// models/Admin.js - SIMPLIFIED VERSION
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const adminSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    avatar: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      enum: ["super_admin", "admin", "manager"],
      default: "admin",
    },
    permissions: {
      products: { type: Boolean, default: true },
      rent: { type: Boolean, default: true },
      orders: { type: Boolean, default: true },
      customers: { type: Boolean, default: true },
      analytics: { type: Boolean, default: true },
      reviews: { type: Boolean, default: true },
      settings: { type: Boolean, default: true },
      categories: { type: Boolean, default: true },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Compare password method
adminSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compareSync(candidatePassword, this.password);
};

// ✅ SIMPLE - Check if model exists
module.exports = mongoose.models.Admin || mongoose.model("Admin", adminSchema);
