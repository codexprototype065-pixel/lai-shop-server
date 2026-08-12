const Product = require("../models/product");
const ProductCategory = require("../models/productCategory");

// @desc    Get all products
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res) => {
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

    const products = await Product.find(filter)
      .populate("category", "name description subCat") // Populate category
      .sort(sortOption)
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Product.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: products,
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
      message: "Error fetching products",
      error: error.message,
    });
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      "category",
      "name description subCat",
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching product",
      error: error.message,
    });
  }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private (admin only)
const createProduct = async (req, res) => {
  try {
    const {
      category,
      type,
      name,
      description,
      price,
      image,
      subImages,
      instock,
    } = req.body;

    // Check if category exists
    const categoryExists = await ProductCategory.findById(category);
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

    const product = new Product({
      name,
      description,
      category,
      type,
      price,
      image,
      subImages: subImages || [],
      instock: instock !== undefined ? instock : true,
    });

    await product.save();

    const populatedProduct = await Product.findById(product._id).populate(
      "category",
      "name description subCat",
    );

    res.status(201).json({
      success: true,
      data: populatedProduct,
      message: "Product created successfully",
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
      message: "Error creating product",
      error: error.message,
    });
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (admin only)
const updateProduct = async (req, res) => {
  try {
    const { category, type } = req.body;

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // If category is being updated, check if it exists
    if (category && category !== product.category.toString()) {
      const categoryExists = await ProductCategory.findById(category);
      if (!categoryExists) {
        return res.status(400).json({
          success: false,
          message: "Category not found",
        });
      }
    }

    // If type is being updated, check if it exists in category
    const categoryId = category || product.category;
    const categoryObj = await ProductCategory.findById(categoryId);
    if (type && categoryObj && !categoryObj.subCat.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Type "${type}" does not exist in category "${categoryObj.name}"`,
      });
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      },
    ).populate("category", "name description subCat");

    res.status(200).json({
      success: true,
      data: updatedProduct,
      message: "Product updated successfully",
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
      message: "Error updating product",
      error: error.message,
    });
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (admin only)
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    await product.deleteOne();

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting product",
      error: error.message,
    });
  }
};

// @desc    Get products by category
// @route   GET /api/products/category/:categoryId
// @access  Public
const getProductsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const category = await ProductCategory.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const products = await Product.find({ category: categoryId })
      .populate("category", "name description subCat")
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Product.countDocuments({ category: categoryId });

    res.status(200).json({
      success: true,
      data: products,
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
      message: "Error fetching products by category",
      error: error.message,
    });
  }
};

// @desc    Update product stock
// @route   PATCH /api/products/:id/stock
// @access  Private (admin only)
const updateProductStock = async (req, res) => {
  try {
    const { instock } = req.body;

    if (typeof instock !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "instock must be a boolean value",
      });
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { instock },
      {
        new: true,
        runValidators: true,
      },
    ).populate("category", "name description subCat");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      data: product,
      message: "Product stock updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating stock",
      error: error.message,
    });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductsByCategory,
  updateProductStock,
};
