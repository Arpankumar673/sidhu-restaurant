const Razorpay = require('razorpay');
const crypto = require('crypto');
const Order = require('../models/Order');
const ErrorResponse = require('../utils/errorResponse');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

// @desc    Create Razorpay order
// @route   POST /api/v1/payments/create-order
// @access  Private
exports.createRazorpayOrder = async (req, res, next) => {
    try {
        const { orderId } = req.body;
        const order = await Order.findById(orderId);
        if (!order) return next(new ErrorResponse('Order not found', 404));

        const options = {
            amount: Math.round(order.totalAmount * 100), // paise
            currency: 'INR',
            receipt: order.orderNumber,
            notes: { orderId: order._id.toString(), customerEmail: order.customerInfo.email }
        };

        const razorpayOrder = await razorpay.orders.create(options);
        order.payment.razorpayOrderId = razorpayOrder.id;
        await order.save();

        res.status(200).json({
            success: true,
            data: {
                razorpayOrderId: razorpayOrder.id,
                amount: razorpayOrder.amount,
                currency: razorpayOrder.currency,
                keyId: process.env.RAZORPAY_KEY_ID,
                orderNumber: order.orderNumber,
                customerName: order.customerInfo.name,
                customerEmail: order.customerInfo.email,
                customerPhone: order.customerInfo.phone
            }
        });
    } catch (err) { next(err); }
};

// @desc    Verify Razorpay payment
// @route   POST /api/v1/payments/verify
// @access  Private
exports.verifyPayment = async (req, res, next) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

        // Verify signature
        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString()).digest('hex');

        if (expectedSignature !== razorpay_signature) {
            return next(new ErrorResponse('Payment verification failed', 400));
        }

        const order = await Order.findByIdAndUpdate(orderId, {
            'payment.status': 'paid',
            'payment.razorpayPaymentId': razorpay_payment_id,
            'payment.razorpaySignature': razorpay_signature,
            'payment.paidAt': Date.now(),
            status: 'confirmed'
        }, { new: true });

        res.status(200).json({ success: true, message: 'Payment verified successfully', data: order });
    } catch (err) { next(err); }
};

// @desc    Initiate refund
// @route   POST /api/v1/payments/refund/:orderId
// @access  Private (Admin)
exports.initiateRefund = async (req, res, next) => {
    try {
        const order = await Order.findById(req.params.orderId);
        if (!order) return next(new ErrorResponse('Order not found', 404));
        if (order.payment.status !== 'paid') return next(new ErrorResponse('Order was not paid online', 400));

        const refund = await razorpay.payments.refund(order.payment.razorpayPaymentId, {
            amount: Math.round((req.body.amount || order.totalAmount) * 100),
            notes: { reason: req.body.reason || 'Customer cancellation' }
        });

        order.payment.refundId = refund.id;
        order.payment.refundedAt = Date.now();
        order.payment.refundAmount = (req.body.amount || order.totalAmount);
        order.payment.status = 'refunded';
        order.status = 'refunded';
        await order.save();

        res.status(200).json({ success: true, message: 'Refund initiated successfully', data: { refundId: refund.id } });
    } catch (err) { next(err); }
};

// @desc    Get payment config (public key)
// @route   GET /api/v1/payments/config
// @access  Public
exports.getPaymentConfig = async (req, res, next) => {
    res.status(200).json({ success: true, keyId: process.env.RAZORPAY_KEY_ID, currency: 'INR' });
};
