const ProductCategory = require("../models/productCategory");

// @desc    Get all categories
// @route   GET /api/product-categories
// @access  Public
const getCategories = async (req, res) => {
  try {
    const { search } = req.query;

    let filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const categories = await ProductCategory.find(filter).sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching categories",
      error: error.message,
    });
  }
};

// @desc    Get single category
// @route   GET /api/product-categories/:id
// @access  Public
const getCategoryById = async (req, res) => {
  try {
    const category = await ProductCategory.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching category",
      error: error.message,
    });
  }
};

// @desc    Create new category
// @route   POST /api/product-categories
// @access  Private (admin only)
const createCategory = async (req, res) => {
  try {
    const { name, description, subCat } = req.body;

    // Check if category already exists
    const existingCategory = await ProductCategory.findOne({ name });
    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: "Category with this name already exists",
      });
    }

    const category = new ProductCategory({
      name,
      description,
      subCat: subCat || [],
    });

    await category.save();

    res.status(201).json({
      success: true,
      data: category,
      message: "Category created successfully",
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors,
      });
    }
    res.status(500).json({
      success: false,
      message: "Error creating category",
      error: error.message,
    });
  }
};

// @desc    Update category
// @route   PUT /api/product-categories/:id
// @access  Private (admin only)
const updateCategory = async (req, res) => {
  try {
    const { name, description, subCat } = req.body;

    const category = await ProductCategory.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // Check if name is being changed and if it already exists
    if (name && name !== category.name) {
      const existingCategory = await ProductCategory.findOne({ name });
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: "Category with this name already exists",
        });
      }
    }

    const updatedCategory = await ProductCategory.findByIdAndUpdate(
      req.params.id,
      {
        name: name || category.name,
        description: description || category.description,
        subCat: subCat || category.subCat,
      },
      {
        new: true,
        runValidators: true,
      },
    );

    res.status(200).json({
      success: true,
      data: updatedCategory,
      message: "Category updated successfully",
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors,
      });
    }
    res.status(500).json({
      success: false,
      message: "Error updating category",
      error: error.message,
    });
  }
};

// @desc    Delete category
// @route   DELETE /api/product-categories/:id
// @access  Private (admin only)
const deleteCategory = async (req, res) => {
  try {
    const category = await ProductCategory.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    await category.deleteOne();

    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting category",
      error: error.message,
    });
  }
};

// @desc    Add sub-category to category
// @route   POST /api/product-categories/:id/subcat
// @access  Private (admin only)
const addSubCategory = async (req, res) => {
  try {
    const { subCategory } = req.body;

    if (!subCategory || !subCategory.trim()) {
      return res.status(400).json({
        success: false,
        message: "Sub-category name is required",
      });
    }

    const category = await ProductCategory.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // Check if sub-category already exists
    if (category.subCat.includes(subCategory.trim())) {
      return res.status(400).json({
        success: false,
        message: "Sub-category already exists",
      });
    }

    category.subCat.push(subCategory.trim());
    await category.save();

    res.status(200).json({
      success: true,
      data: category,
      message: "Sub-category added successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error adding sub-category",
      error: error.message,
    });
  }
};

// @desc    Remove sub-category from category
// @route   DELETE /api/product-categories/:id/subcat/:subCatName
// @access  Private (admin only)
const removeSubCategory = async (req, res) => {
  try {
    const { subCatName } = req.params;

    const category = await ProductCategory.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    category.subCat = category.subCat.filter((sub) => sub !== subCatName);
    await category.save();

    res.status(200).json({
      success: true,
      data: category,
      message: "Sub-category removed successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error removing sub-category",
      error: error.message,
    });
  }
};

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  addSubCategory,
  removeSubCategory,
};
