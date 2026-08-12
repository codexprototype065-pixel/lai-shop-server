// server.js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const morgan = require("morgan");
const passport = require("passport");
const bcrypt = require("bcryptjs");
require("dotenv").config();

// ✅ FIX: Clear model cache BEFORE importing models
// This prevents OverwriteModelError
mongoose.connection.models = {};

// Import routes
const adminRoutes = require("./routes/adminRoutes");
const productCategoryRoutes = require("./routes/productCategoryRoutes");
const productRoutes = require("./routes/productRoutes");
const rentCategoryRoutes = require("./routes/rentCategoryRoutes");
const rentRoutes = require("./routes/rentRoutes");
const authRoutes = require("./routes/authRoutes");
const favoritesRoutes = require("./routes/favoritesRoutes");
const ratingRoutes = require("./routes/ratingRoutes");
const orderRoutes = require("./routes/orderRoutes");

// Import Admin model
const Admin = require("./models/Admin");

// Passport config
require("./config/passport")(passport);

const app = express();

// Middleware
app.use(express.json());
app.use(
  cors({
    origin: ["http://localhost:3000", "http://localhost:3001"],
    credentials: true,
  }),
);
app.use(morgan("dev"));

// Passport middleware
app.use(passport.initialize());

// Routes
app.use("/api/admin", adminRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/product-categories", productCategoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/rent-categories", rentCategoryRoutes);
app.use("/api/rent", rentRoutes);
app.use("/api/favorites", favoritesRoutes);
app.use("/api/ratings", ratingRoutes);
app.use("/api/orders", orderRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: "Something went wrong!",
    error: err.message,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

const PORT = process.env.PORT || 8000;

mongoose
  .connect(process.env.MONGO_URL)
  .then(async () => {
    // ✅ CREATE ADMIN AUTOMATICALLY
    try {
      const adminExists = await Admin.findOne({});
      if (!adminExists) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash("admin123", salt);

        await Admin.create({
          email: "admin@prorent.com",
          password: hashedPassword,
          name: "Super Admin",
          role: "super_admin",
          isActive: true,
          permissions: {
            products: true,
            rent: true,
            orders: true,
            customers: true,
            analytics: true,
            reviews: true,
            settings: true,
            categories: true,
          },
        });

        console.log("✅ Admin created successfully!");
        console.log("   Email: admin@prorent.com");
        console.log("   Password: admin123");
      } else {
        console.log("✅ Admin already exists");
      }
    } catch (error) {
      console.error("❌ Error creating admin:", error);
    }

    app.listen(PORT, () => {
      console.log(`✅ Server is running on port ${PORT}`);
      console.log(`✅ Database connected successfully`);
    });
  })
  .catch((error) => {
    console.log("❌ Database connection failed:", error);
    process.exit(1);
  });
