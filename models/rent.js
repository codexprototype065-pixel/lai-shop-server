const mongoose = require("mongoose");

const rentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Item name is required"],
      trim: true,
      maxlength: [100, "Item name cannot exceed 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RentCategory",
      required: [true, "Category is required"],
    },
    type: {
      type: String,
      required: [true, "Item type is required"],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Rent price is required"],
      min: [0, "Price cannot be negative"],
    },
    image: {
      type: String,
      required: [true, "Image URL is required"],
      trim: true,
    },
    subImages: {
      type: [String],
      default: [],
    },
    available: {
      type: Boolean,
      default: true,
    },
    // Add rating fields
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviews: {
      type: Number,
      default: 0,
    },
    ratings: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        rating: {
          type: Number,
          min: 1,
          max: 5,
        },
        review: {
          type: String,
          trim: true,
          maxlength: 500,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  },
);

// Index for faster searches
rentSchema.index({ name: "text", description: "text" });
rentSchema.index({ category: 1 });

module.exports = mongoose.models.Rent || mongoose.model("Rent", rentSchema);
