const nodemailer = require("nodemailer");

// Create transporter with better configuration
const createTransporter = () => {
  // Check if credentials exist
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    console.log("⚠️ Email credentials not found in environment variables");
    return null;
  }

  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
};

// Generate invoice HTML
const generateInvoiceHTML = (order) => {
  const itemsHtml = order.items
    .map(
      (item) => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.name}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">$${item.price.toLocaleString()}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">$${item.total.toLocaleString()}</td>
    </tr>
  `,
    )
    .join("");

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; background: #f8f9fa; }
        .header { background: linear-gradient(135deg, #00d4ff 0%, #7b2ffc 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .header h1 { color: #fff; margin: 0; font-size: 28px; }
        .header p { color: rgba(255,255,255,0.8); margin: 5px 0 0; }
        .content { background: #fff; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .info { background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .info-item { padding: 5px 0; }
        .info-item strong { color: #333; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { background: #f1f3f5; padding: 12px; text-align: left; font-weight: 600; color: #333; }
        td { padding: 12px; border-bottom: 1px solid #e9ecef; color: #333; }
        .total { text-align: right; font-size: 20px; font-weight: 700; padding: 20px 0; border-top: 3px solid #00d4ff; margin-top: 20px; color: #00d4ff; }
        .footer { text-align: center; margin-top: 30px; color: #999; font-size: 12px; border-top: 1px solid #e9ecef; padding-top: 20px; }
        .brand { color: #00d4ff; font-weight: 700; }
        .status { display: inline-block; padding: 4px 12px; border-radius: 4px; font-weight: 600; background: #28a745; color: #fff; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>ProRent</h1>
        <p>Traditional Chin Collection</p>
      </div>
      
      <div class="content">
        <h2 style="color: #333;">Order Confirmation</h2>
        <p style="color: #666;">Dear ${order.userInfo.name},</p>
        <p style="color: #666;">Thank you for your order! Your order has been confirmed and is being processed.</p>
        
        <div class="info">
          <div class="info-grid">
            <div class="info-item"><strong>Order #:</strong> ${order.orderNumber}</div>
            <div class="info-item"><strong>Date:</strong> ${new Date(order.createdAt).toLocaleString()}</div>
            <div class="info-item"><strong>Status:</strong> <span class="status">${order.status.toUpperCase()}</span></div>
            <div class="info-item"><strong>Payment:</strong> ${order.paymentMethod}</div>
          </div>
        </div>

        <h3 style="color: #333;">Order Items</h3>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th style="text-align: center;">Qty</th>
              <th style="text-align: right;">Price</th>
              <th style="text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <div class="total">
          Total: $${order.total.toLocaleString()}
        </div>

        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e9ecef;">
          <h4 style="color: #333;">Delivery Details</h4>
          <p style="color: #666; margin: 5px 0;">
            <strong>Name:</strong> ${order.userInfo.name}<br>
            <strong>Email:</strong> ${order.userInfo.email}<br>
            ${order.userInfo.phone ? `<strong>Phone:</strong> ${order.userInfo.phone}<br>` : ""}
            ${order.userInfo.address ? `<strong>Address:</strong> ${order.userInfo.address}` : ""}
          </p>
        </div>

        <div class="footer">
          <p>Thank you for shopping with <span class="brand">ProRent</span></p>
          <p>Preserving Chin heritage through fashion</p>
          <p style="color: #ccc; font-size: 11px;">This is a system generated invoice. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Send invoice email
const sendInvoiceEmail = async (order) => {
  try {
    console.log("📧 Attempting to send email...");
    console.log("📧 To:", order.userInfo.email);
    console.log("📧 Order:", order.orderNumber);

    const transporter = createTransporter();

    if (!transporter) {
      console.log("❌ Transporter not created. Check email credentials.");
      return { success: false, error: "Email credentials not configured" };
    }

    // Verify transporter
    try {
      await transporter.verify();
      console.log("✅ Transporter verified successfully");
    } catch (verifyError) {
      console.error("❌ Transporter verification failed:", verifyError.message);
      return { success: false, error: "Email server verification failed" };
    }

    const mailOptions = {
      from: `"ProRent" <${process.env.EMAIL_USER}>`,
      to: order.userInfo.email,
      subject: `Order Confirmation - ${order.orderNumber}`,
      html: generateInvoiceHTML(order),
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent successfully!");
    console.log("✅ Message ID:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Error sending email:", error.message);
    return { success: false, error: error.message };
  }
};

module.exports = { sendInvoiceEmail };
