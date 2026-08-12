const express = require("express");
const router = express.Router();
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductsByCategory,
  updateProductStock,
} = require("../controllers/productController");

// Public routes
router.get("/", getProducts);
router.get("/category/:categoryId", getProductsByCategory);
router.get("/:id", getProductById);

// Private routes (admin only - add authentication middleware later)
router.post("/", createProduct);
router.put("/:id", updateProduct);
router.patch("/:id/stock", updateProductStock);
router.delete("/:id", deleteProduct);

module.exports = router;
