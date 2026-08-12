const RentCategory = require("../models/rentCategory");

// @desc    Get all rent categories
// @route   GET /api/rent-categories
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

    const categories = await RentCategory.find(filter).sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching rent categories",
      error: error.message,
    });
  }
};

// @desc    Get single rent category
// @route   GET /api/rent-categories/:id
// @access  Public
const getCategoryById = async (req, res) => {
  try {
    const category = await RentCategory.findById(req.params.id);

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
      message: "Error fetching rent category",
      error: error.message,
    });
  }
};

// @desc    Create new rent category
// @route   POST /api/rent-categories
// @access  Private (admin only)
const createCategory = async (req, res) => {
  try {
    const { name, description, subCat } = req.body;

    // Check if category already exists
    const existingCategory = await RentCategory.findOne({ name });
    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: "Category with this name already exists",
      });
    }

    const category = new RentCategory({
      name,
      description,
      subCat: subCat || [],
    });

    await category.save();

    res.status(201).json({
      success: true,
      data: category,
      message: "Rent category created successfully",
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
      message: "Error creating rent category",
      error: error.message,
    });
  }
};

// @desc    Update rent category
// @route   PUT /api/rent-categories/:id
// @access  Private (admin only)
const updateCategory = async (req, res) => {
  try {
    const { name, description, subCat } = req.body;

    const category = await RentCategory.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // Check if name is being changed and if it already exists
    if (name && name !== category.name) {
      const existingCategory = await RentCategory.findOne({ name });
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: "Category with this name already exists",
        });
      }
    }

    const updatedCategory = await RentCategory.findByIdAndUpdate(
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
      message: "Rent category updated successfully",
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
      message: "Error updating rent category",
      error: error.message,
    });
  }
};

// @desc    Delete rent category
// @route   DELETE /api/rent-categories/:id
// @access  Private (admin only)
const deleteCategory = async (req, res) => {
  try {
    const category = await RentCategory.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    await category.deleteOne();

    res.status(200).json({
      success: true,
      message: "Rent category deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting rent category",
      error: error.message,
    });
  }
};

// @desc    Add sub-category to rent category
// @route   POST /api/rent-categories/:id/subcat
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

    const category = await RentCategory.findById(req.params.id);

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

// @desc    Remove sub-category from rent category
// @route   DELETE /api/rent-categories/:id/subcat/:subCatName
// @access  Private (admin only)
const removeSubCategory = async (req, res) => {
  try {
    const { subCatName } = req.params;

    const category = await RentCategory.findById(req.params.id);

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
