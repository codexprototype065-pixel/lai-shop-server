const express = require("express");
const router = express.Router();
const {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  addSubCategory,
  removeSubCategory,
} = require("../controllers/productCategoryController");

// Public routes
router.get("/", getCategories);
router.get("/:id", getCategoryById);

// Private routes (admin only - add authentication middleware later)
router.post("/", createCategory);
router.put("/:id", updateCategory);
router.delete("/:id", deleteCategory);
router.post("/:id/subcat", addSubCategory);
router.delete("/:id/subcat/:subCatName", removeSubCategory);

module.exports = router;
