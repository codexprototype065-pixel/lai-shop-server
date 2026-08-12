const User = require("../models/user");
const Product = require("../models/product");
const Rent = require("../models/rent");

// @desc    Add product to favorites
// @route   POST /api/favorites/product/:productId
// @access  Private
const addProductFavorite = async (req, res) => {
  try {
    const { productId } = req.params;
    const userId = req.user.id;

    console.log("Product ID:", productId);
    console.log("User ID:", userId);

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Ensure favorites array exists
    if (!user.favorites) {
      user.favorites = [];
    }

    // Check if already favorited - convert both to strings for comparison
    const isFavorited = user.favorites.some(
      (id) => id.toString() === productId.toString(),
    );

    if (isFavorited) {
      // Remove from favorites
      user.favorites = user.favorites.filter(
        (id) => id.toString() !== productId.toString(),
      );
      await user.save();

      return res.status(200).json({
        success: true,
        message: "Product removed from favorites",
        favorited: false,
      });
    }

    // Add to favorites
    user.favorites.push(productId);
    await user.save();

    console.log("User favorites after update:", user.favorites);

    res.status(200).json({
      success: true,
      message: "Product added to favorites",
      favorited: true,
    });
  } catch (error) {
    console.error("Error updating favorites:", error);
    res.status(500).json({
      success: false,
      message: "Error updating favorites",
      error: error.message,
    });
  }
};

// @desc    Add rent item to favorites
// @route   POST /api/favorites/rent/:rentId
// @access  Private
const addRentFavorite = async (req, res) => {
  try {
    const { rentId } = req.params;
    const userId = req.user.id;

    const rent = await Rent.findById(rentId);
    if (!rent) {
      return res.status(404).json({
        success: false,
        message: "Rent item not found",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.rentFavorites) {
      user.rentFavorites = [];
    }

    const isFavorited = user.rentFavorites.some(
      (id) => id.toString() === rentId.toString(),
    );

    if (isFavorited) {
      user.rentFavorites = user.rentFavorites.filter(
        (id) => id.toString() !== rentId.toString(),
      );
      await user.save();

      return res.status(200).json({
        success: true,
        message: "Rent item removed from favorites",
        favorited: false,
      });
    }

    user.rentFavorites.push(rentId);
    await user.save();

    res.status(200).json({
      success: true,
      message: "Rent item added to favorites",
      favorited: true,
    });
  } catch (error) {
    console.error("Error updating favorites:", error);
    res.status(500).json({
      success: false,
      message: "Error updating favorites",
      error: error.message,
    });
  }
};

// @desc    Get user's favorites
// @route   GET /api/favorites
// @access  Private
const getFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate("favorites")
      .populate("rentFavorites");

    res.status(200).json({
      success: true,
      data: {
        products: user.favorites || [],
        rent: user.rentFavorites || [],
      },
    });
  } catch (error) {
    console.error("Error fetching favorites:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching favorites",
      error: error.message,
    });
  }
};

// @desc    Check if product is favorited
// @route   GET /api/favorites/product/:productId/check
// @access  Private
const checkProductFavorite = async (req, res) => {
  try {
    const { productId } = req.params;
    const user = await User.findById(req.user.id);

    if (!user || !user.favorites) {
      return res.status(200).json({
        success: true,
        favorited: false,
      });
    }

    const isFavorited = user.favorites.some(
      (id) => id.toString() === productId.toString(),
    );

    res.status(200).json({
      success: true,
      favorited: isFavorited,
    });
  } catch (error) {
    console.error("Error checking favorite:", error);
    res.status(500).json({
      success: false,
      message: "Error checking favorite",
      error: error.message,
    });
  }
};

module.exports = {
  addProductFavorite,
  addRentFavorite,
  getFavorites,
  checkProductFavorite,
};
