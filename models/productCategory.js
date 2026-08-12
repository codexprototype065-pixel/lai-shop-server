const mongoose = require("mongoose");

const productCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      unique: true,
      maxlength: [50, "Category name cannot exceed 50 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    subCat: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

// Index for faster searches
productCategorySchema.index({ name: "text", description: "text" });

module.exports = mongoose.model("ProductCategory", productCategorySchema);
