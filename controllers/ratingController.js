const Product = require("../models/product");
const User = require("../models/user");
const Rent = require("../models/rent");

// @desc    Rate a product
// @route   POST /api/ratings/product/:productId
// @access  Private
const rateProduct = async (req, res) => {
  try {
    // Add this check - if req.body is undefined or empty
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Request body is missing. Please provide rating and review.",
      });
    }

    const { productId } = req.params;
    const { rating, review } = req.body;
    const userId = req.user.id;

    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Check if user already rated this product
    const existingRating = product.ratings.find(
      (r) => r.user.toString() === userId,
    );

    if (existingRating) {
      existingRating.rating = rating;
      existingRating.review = review || existingRating.review;
      existingRating.createdAt = Date.now();
    } else {
      product.ratings.push({
        user: userId,
        rating,
        review: review || "",
      });
    }

    // Update product's average rating
    const totalRating = product.ratings.reduce((sum, r) => sum + r.rating, 0);
    product.rating = totalRating / product.ratings.length;
    product.reviews = product.ratings.length;

    await product.save();

    // Update user's ratings
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const userRating = user.ratings.find(
      (r) => r.productId && r.productId.toString() === productId,
    );

    if (userRating) {
      userRating.rating = rating;
      userRating.review = review || userRating.review;
      userRating.createdAt = Date.now();
    } else {
      user.ratings.push({
        productId,
        rating,
        review: review || "",
      });
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Product rated successfully",
      data: {
        rating: product.rating,
        reviews: product.reviews,
      },
    });
  } catch (error) {
    console.error("Error rating product:", error);
    res.status(500).json({
      success: false,
      message: "Error rating product",
      error: error.message,
    });
  }
};

// @desc    Rate a rent item
// @route   POST /api/ratings/rent/:rentId
// @access  Private
const rateRent = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Request body is missing. Please provide rating and review.",
      });
    }

    const { rentId } = req.params;
    const { rating, review } = req.body;
    const userId = req.user.id;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    // Check if rent item exists
    const rent = await Rent.findById(rentId);
    if (!rent) {
      return res.status(404).json({
        success: false,
        message: "Rent item not found",
      });
    }

    // Check if user already rated this rent item
    const existingRating = rent.ratings.find(
      (r) => r.user.toString() === userId,
    );

    if (existingRating) {
      existingRating.rating = rating;
      existingRating.review = review || existingRating.review;
      existingRating.createdAt = Date.now();
    } else {
      rent.ratings.push({
        user: userId,
        rating,
        review: review || "",
      });
    }

    // Update rent item's average rating
    const totalRating = rent.ratings.reduce((sum, r) => sum + r.rating, 0);
    rent.rating = totalRating / rent.ratings.length;
    rent.reviews = rent.ratings.length;

    await rent.save();

    // Update user's rent ratings
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const userRating = user.rentRatings.find(
      (r) => r.rentId && r.rentId.toString() === rentId,
    );

    if (userRating) {
      userRating.rating = rating;
      userRating.review = review || userRating.review;
      userRating.createdAt = Date.now();
    } else {
      user.rentRatings.push({
        rentId,
        rating,
        review: review || "",
      });
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Rent item rated successfully",
      data: {
        rating: rent.rating,
        reviews: rent.reviews,
      },
    });
  } catch (error) {
    console.error("Error rating rent item:", error);
    res.status(500).json({
      success: false,
      message: "Error rating rent item",
      error: error.message,
    });
  }
};

// @desc    Get user's all ratings
// @route   GET /api/ratings
// @access  Private
const getUserRatings = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate("ratings.productId", "name image price")
      .populate("rentRatings.rentId", "name image price");

    res.status(200).json({
      success: true,
      data: {
        productRatings: user.ratings || [],
        rentRatings: user.rentRatings || [],
      },
    });
  } catch (error) {
    console.error("Error fetching user ratings:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching ratings",
      error: error.message,
    });
  }
};

// @desc    Get product ratings
// @route   GET /api/ratings/product/:productId
// @access  Public
const getProductRatings = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId).populate(
      "ratings.user",
      "name avatar",
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      data: {
        average: product.rating || 0,
        total: product.reviews || 0,
        ratings: product.ratings || [],
      },
    });
  } catch (error) {
    console.error("Error fetching product ratings:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching product ratings",
      error: error.message,
    });
  }
};

// @desc    Get rent item ratings
// @route   GET /api/ratings/rent/:rentId
// @access  Public
const getRentRatings = async (req, res) => {
  try {
    const { rentId } = req.params;

    const users = await User.find(
      { "rentRatings.rentId": rentId },
      { name: 1, avatar: 1, rentRatings: 1 },
    );

    const ratings = users
      .map((user) => {
        const rating = user.rentRatings.find(
          (r) => r.rentId && r.rentId.toString() === rentId,
        );
        return {
          user: {
            name: user.name,
            avatar: user.avatar,
          },
          rating: rating?.rating || 0,
          review: rating?.review || "",
          createdAt: rating?.createdAt || null,
        };
      })
      .filter((r) => r.rating > 0);

    const total = ratings.length;
    const average =
      total > 0 ? ratings.reduce((sum, r) => sum + r.rating, 0) / total : 0;

    res.status(200).json({
      success: true,
      data: {
        average: average,
        total: total,
        ratings: ratings,
      },
    });
  } catch (error) {
    console.error("Error fetching rent ratings:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching rent ratings",
      error: error.message,
    });
  }
};

// @desc    Delete product rating
// @route   DELETE /api/ratings/product/:productId
// @access  Private
const deleteProductRating = async (req, res) => {
  try {
    const { productId } = req.params;
    const userId = req.user.id;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    product.ratings = product.ratings.filter(
      (r) => r.user.toString() !== userId,
    );

    if (product.ratings.length > 0) {
      const totalRating = product.ratings.reduce((sum, r) => sum + r.rating, 0);
      product.rating = totalRating / product.ratings.length;
      product.reviews = product.ratings.length;
    } else {
      product.rating = 0;
      product.reviews = 0;
    }

    await product.save();

    const user = await User.findById(userId);
    user.ratings = user.ratings.filter(
      (r) => r.productId && r.productId.toString() !== productId,
    );
    await user.save();

    res.status(200).json({
      success: true,
      message: "Product rating deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting product rating:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting product rating",
      error: error.message,
    });
  }
};

// @desc    Delete rent rating
// @route   DELETE /api/ratings/rent/:rentId
// @access  Private
const deleteRentRating = async (req, res) => {
  try {
    const { rentId } = req.params;
    const userId = req.user.id;

    const user = await User.findById(userId);
    user.rentRatings = user.rentRatings.filter(
      (r) => r.rentId && r.rentId.toString() !== rentId,
    );
    await user.save();

    res.status(200).json({
      success: true,
      message: "Rent rating deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting rent rating:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting rent rating",
      error: error.message,
    });
  }
};

module.exports = {
  rateProduct,
  rateRent,
  getUserRatings,
  getProductRatings,
  getRentRatings,
  deleteProductRating,
  deleteRentRating,
};
