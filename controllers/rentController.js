const Rent = require("../models/rent");
const RentCategory = require("../models/rentCategory");

// @desc    Get all rent items
// @route   GET /api/rent
// @access  Public
const getRentItems = async (req, res) => {
  try {
    const { category, type, search, sort, page = 1, limit = 10 } = req.query;

    // Build filter
    const filter = {};

    if (category) {
      filter.category = category;
    }

    if (type) {
      filter.type = type;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    // Build sort
    let sortOption = {};
    switch (sort) {
      case "price-low":
        sortOption = { price: 1 };
        break;
      case "price-high":
        sortOption = { price: -1 };
        break;
      case "rating":
        sortOption = { rating: -1 };
        break;
      case "name":
        sortOption = { name: 1 };
        break;
      default:
        sortOption = { createdAt: -1 };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const rentItems = await Rent.find(filter)
      .populate("category", "name description subCat")
      .sort(sortOption)
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Rent.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: rentItems,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching rent items",
      error: error.message,
    });
  }
};

// @desc    Get single rent item
// @route   GET /api/rent/:id
// @access  Public
const getRentItemById = async (req, res) => {
  try {
    const rentItem = await Rent.findById(req.params.id).populate(
      "category",
      "name description subCat",
    );

    if (!rentItem) {
      return res.status(404).json({
        success: false,
        message: "Rent item not found",
      });
    }

    res.status(200).json({
      success: true,
      data: rentItem,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching rent item",
      error: error.message,
    });
  }
};

// @desc    Create new rent item
// @route   POST /api/rent
// @access  Private (admin only)
const createRentItem = async (req, res) => {
  try {
    const {
      category,
      type,
      name,
      description,
      price,
      image,
      subImages,
      available,
    } = req.body;

    // Check if category exists
    const categoryExists = await RentCategory.findById(category);
    if (!categoryExists) {
      return res.status(400).json({
        success: false,
        message: "Category not found",
      });
    }

    // Check if type exists in category subCat
    if (!categoryExists.subCat.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Type "${type}" does not exist in category "${categoryExists.name}"`,
      });
    }

    const rentItem = new Rent({
      name,
      description,
      category,
      type,
      price,
      image,
      subImages: subImages || [],
      available: available !== undefined ? available : true,
      rating: 0,
      reviews: 0,
      ratings: [],
    });

    await rentItem.save();

    const populatedRentItem = await Rent.findById(rentItem._id).populate(
      "category",
      "name description subCat",
    );

    res.status(201).json({
      success: true,
      data: populatedRentItem,
      message: "Rent item created successfully",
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
      message: "Error creating rent item",
      error: error.message,
    });
  }
};

// @desc    Update rent item
// @route   PUT /api/rent/:id
// @access  Private (admin only)
const updateRentItem = async (req, res) => {
  try {
    const { category, type } = req.body;

    const rentItem = await Rent.findById(req.params.id);
    if (!rentItem) {
      return res.status(404).json({
        success: false,
        message: "Rent item not found",
      });
    }

    // If category is being updated, check if it exists
    if (category && category !== rentItem.category.toString()) {
      const categoryExists = await RentCategory.findById(category);
      if (!categoryExists) {
        return res.status(400).json({
          success: false,
          message: "Category not found",
        });
      }
    }

    // If type is being updated, check if it exists in category
    const categoryId = category || rentItem.category;
    const categoryObj = await RentCategory.findById(categoryId);
    if (type && categoryObj && !categoryObj.subCat.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Type "${type}" does not exist in category "${categoryObj.name}"`,
      });
    }

    const updatedRentItem = await Rent.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      },
    ).populate("category", "name description subCat");

    res.status(200).json({
      success: true,
      data: updatedRentItem,
      message: "Rent item updated successfully",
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
      message: "Error updating rent item",
      error: error.message,
    });
  }
};

// @desc    Delete rent item
// @route   DELETE /api/rent/:id
// @access  Private (admin only)
const deleteRentItem = async (req, res) => {
  try {
    const rentItem = await Rent.findById(req.params.id);

    if (!rentItem) {
      return res.status(404).json({
        success: false,
        message: "Rent item not found",
      });
    }

    await rentItem.deleteOne();

    res.status(200).json({
      success: true,
      message: "Rent item deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting rent item",
      error: error.message,
    });
  }
};

// @desc    Get rent items by category
// @route   GET /api/rent/category/:categoryId
// @access  Public
const getRentItemsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const category = await RentCategory.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const rentItems = await Rent.find({ category: categoryId })
      .populate("category", "name description subCat")
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Rent.countDocuments({ category: categoryId });

    res.status(200).json({
      success: true,
      data: rentItems,
      category: category,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching rent items by category",
      error: error.message,
    });
  }
};

// @desc    Update rent item availability
// @route   PATCH /api/rent/:id/availability
// @access  Private (admin only)
const updateRentAvailability = async (req, res) => {
  try {
    const { available } = req.body;

    if (typeof available !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "available must be a boolean value",
      });
    }

    const rentItem = await Rent.findByIdAndUpdate(
      req.params.id,
      { available },
      {
        new: true,
        runValidators: true,
      },
    ).populate("category", "name description subCat");

    if (!rentItem) {
      return res.status(404).json({
        success: false,
        message: "Rent item not found",
      });
    }

    res.status(200).json({
      success: true,
      data: rentItem,
      message: "Rent item availability updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating availability",
      error: error.message,
    });
  }
};

module.exports = {
  getRentItems,
  getRentItemById,
  createRentItem,
  updateRentItem,
  deleteRentItem,
  getRentItemsByCategory,
  updateRentAvailability,
};
