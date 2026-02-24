const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

    const message = {
        from: `Sidhu Punjabi Restaurant <${process.env.EMAIL_FROM}>`,
        to: options.email,
        subject: options.subject,
        html: options.html || options.message
    };

    const info = await transporter.sendMail(message);
    console.log(`📧 Email sent: ${info.messageId}`);
};

// Email templates
const emailTemplates = {
    orderConfirmation: (order) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #1a0a00; color: #fff; padding: 30px; border-radius: 12px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #d4a017; font-size: 28px;">🍛 Sidhu Punjabi Restaurant</h1>
        <p style="color: #ccc;">Order Confirmed!</p>
      </div>
      <div style="background: #2a1500; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
        <h2 style="color: #d4a017;">Order #${order.orderNumber}</h2>
        <p>Status: <strong style="color: #4CAF50;">${order.status.toUpperCase()}</strong></p>
        <p>Total: <strong style="color: #d4a017;">₹${order.totalAmount}</strong></p>
      </div>
      <div style="text-align: center; margin-top: 30px;">
        <a href="${process.env.CLIENT_URL}/order-tracking.html?id=${order._id}" 
           style="background: #d4a017; color: #000; padding: 12px 30px; border-radius: 25px; text-decoration: none; font-weight: bold;">
          Track Your Order
        </a>
      </div>
      <p style="text-align: center; color: #999; margin-top: 30px; font-size: 12px;">
        Thank you for ordering from Sidhu Punjabi Restaurant! 🙏
      </p>
    </div>
  `,

    reservationConfirmation: (reservation) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #1a0a00; color: #fff; padding: 30px; border-radius: 12px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #d4a017; font-size: 28px;">🍛 Sidhu Punjabi Restaurant</h1>
        <p style="color: #ccc;">Table Reservation Confirmed!</p>
      </div>
      <div style="background: #2a1500; padding: 20px; border-radius: 8px;">
        <h2 style="color: #d4a017;">Reservation #${reservation.reservationNumber}</h2>
        <p>Date: <strong>${new Date(reservation.date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong></p>
        <p>Time: <strong>${reservation.time}</strong></p>
        <p>Party Size: <strong>${reservation.partySize} guests</strong></p>
        <p>Area: <strong>${reservation.tableArea}</strong></p>
      </div>
      <p style="text-align: center; color: #999; margin-top: 30px; font-size: 12px;">
        We look forward to serving you! 🙏
      </p>
    </div>
  `,

    welcomeEmail: (user) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #1a0a00; color: #fff; padding: 30px; border-radius: 12px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #d4a017; font-size: 28px;">🍛 Sidhu Punjabi Restaurant</h1>
        <h2>Welcome, ${user.name}! 🎉</h2>
      </div>
      <p style="color: #ccc;">You've successfully joined the Sidhu family. Enjoy authentic Punjabi flavors delivered to your doorstep!</p>
      <div style="text-align: center; margin-top: 30px;">
        <a href="${process.env.CLIENT_URL}/menu.html" 
           style="background: #d4a017; color: #000; padding: 12px 30px; border-radius: 25px; text-decoration: none; font-weight: bold;">
          Explore Our Menu
        </a>
      </div>
    </div>
  `
};

module.exports = { sendEmail, emailTemplates };
