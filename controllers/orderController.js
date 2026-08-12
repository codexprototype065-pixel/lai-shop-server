const Order = require("../models/order");
const User = require("../models/user");
const Product = require("../models/product");
const Rent = require("../models/rent");
const { sendInvoiceEmail } = require("../services/emailService");

function generateOrderNumber() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0");
  return `ORD-${year}${month}${day}-${random}`;
}

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
  try {
    const { items, total, userInfo, notes, paymentMethod } = req.body;
    const userId = req.user.id;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    // Get user info
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Calculate subtotal
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);

    // Create order with explicit orderNumber
    const orderData = {
      user: userId,
      orderNumber: generateOrderNumber(), // Explicitly set orderNumber
      userInfo: {
        name: userInfo?.name || user.name,
        email: userInfo?.email || user.email,
        phone: userInfo?.phone || "",
        address: userInfo?.address || "",
      },
      items: items.map((item) => ({
        productId: item.isRental ? undefined : item.id,
        rentId: item.isRental ? item.id : undefined,
        name: item.name,
        type: item.isRental ? "rent" : "product",
        quantity: item.quantity,
        price: item.price,
        total: item.price * item.quantity,
        image: item.image,
      })),
      subtotal: subtotal,
      total: total || subtotal,
      notes: notes || "",
      paymentMethod: paymentMethod || "bank_transfer",
      status: "pending",
    };

    console.log("Order data before save:", orderData);

    const order = new Order(orderData);

    // Save the order
    await order.save();

    console.log("Order saved with number:", order.orderNumber);

    // Populate the order with product/rent details
    const populatedOrder = await Order.findById(order._id)
      .populate("user", "name email avatar")
      .populate("items.productId", "name image price")
      .populate("items.rentId", "name image price");

    res.status(201).json({
      success: true,
      data: populatedOrder,
      message: "Order created successfully",
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({
      success: false,
      message: "Error creating order",
      error: error.message,
    });
  }
};
// @desc    Get user's orders
// @route   GET /api/orders/my-orders
// @access  Private
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .populate("user", "name email avatar")
      .populate("items.productId", "name image price")
      .populate("items.rentId", "name image price");

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message,
    });
  }
};

// @desc    Get all orders (admin)
// @route   GET /api/orders
// @access  Private/Admin
const getOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const filter = {};
    if (status) {
      filter.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .populate("user", "name email avatar")
      .populate("items.productId", "name image price")
      .populate("items.rentId", "name image price")
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Order.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message,
    });
  }
};

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name email avatar")
      .populate("items.productId", "name image price")
      .populate("items.rentId", "name image price");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Check if user owns the order or is admin
    if (
      order.user._id.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view this order",
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching order",
      error: error.message,
    });
  }
};

// @desc    Update order status (admin)
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const orderId = req.params.id;

    const validStatuses = [
      "pending",
      "confirmed",
      "shipped",
      "completed",
      "cancelled",
    ];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Update status
    order.status = status;
    if (notes) order.notes = notes;

    // Set timestamps based on status
    if (status === "confirmed") {
      order.confirmedAt = Date.now();
    } else if (status === "completed") {
      order.completedAt = Date.now();
    } else if (status === "cancelled") {
      order.cancelledAt = Date.now();
    }

    await order.save();

    // If order is confirmed, send invoice email and update purchase history
    if (status === "confirmed") {
      // Add to user's purchase history
      const user = await User.findById(order.user);
      if (user) {
        const purchaseEntry = {
          orderId: order._id,
          orderNumber: order.orderNumber,
          items: order.items.map((item) => ({
            name: item.name,
            type: item.type,
            quantity: item.quantity,
            price: item.price,
            total: item.total,
          })),
          total: order.total,
          status: order.status,
          purchasedAt: new Date(),
        };

        if (!user.purchaseHistory) {
          user.purchaseHistory = [];
        }
        user.purchaseHistory.push(purchaseEntry);
        await user.save();
        console.log(`✅ Purchase history updated for user: ${user.email}`);
      }

      // Send invoice email
      try {
        console.log(
          `📧 Sending invoice email for order ${order.orderNumber}...`,
        );
        const emailResult = await sendInvoiceEmail(order);
        if (emailResult.success) {
          console.log(`✅ Invoice email sent for order ${order.orderNumber}`);
        } else {
          console.error(
            `❌ Failed to send invoice email: ${emailResult.error}`,
          );
        }
      } catch (emailError) {
        console.error("❌ Failed to send invoice email:", emailError);
        // Don't fail the request if email fails
      }
    }

    const updatedOrder = await Order.findById(orderId)
      .populate("user", "name email avatar")
      .populate("items.productId", "name image price")
      .populate("items.rentId", "name image price");

    res.status(200).json({
      success: true,
      data: updatedOrder,
      message: `Order ${status} successfully`,
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({
      success: false,
      message: "Error updating order status",
      error: error.message,
    });
  }
};

// @desc    Delete order (admin)
// @route   DELETE /api/orders/:id
// @access  Private/Admin
const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    await order.deleteOne();

    res.status(200).json({
      success: true,
      message: "Order deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting order:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting order",
      error: error.message,
    });
  }
};

// @desc    Get order statistics (admin)
// @route   GET /api/orders/stats
// @access  Private/Admin
const getOrderStats = async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: "pending" });
    const confirmedOrders = await Order.countDocuments({ status: "confirmed" });
    const completedOrders = await Order.countDocuments({ status: "completed" });
    const cancelledOrders = await Order.countDocuments({ status: "cancelled" });

    // Total revenue from completed orders
    const completedOrdersData = await Order.find({ status: "completed" });
    const totalRevenue = completedOrdersData.reduce(
      (sum, order) => sum + order.total,
      0,
    );

    // Recent orders (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentOrders = await Order.find({
      createdAt: { $gte: sevenDaysAgo },
    }).countDocuments();

    res.status(200).json({
      success: true,
      data: {
        totalOrders,
        pendingOrders,
        confirmedOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue,
        recentOrders,
      },
    });
  } catch (error) {
    console.error("Error fetching order stats:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching order statistics",
      error: error.message,
    });
  }
};

const getOrdersForAdmin = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const filter = {};
    if (status) {
      filter.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .populate("user", "name email avatar")
      .populate("items.productId", "name image price")
      .populate("items.rentId", "name image price")
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Order.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error("Error fetching orders for admin:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message,
    });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
  getOrderStats,
  getOrdersForAdmin,
};
