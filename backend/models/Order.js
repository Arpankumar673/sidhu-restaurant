const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
    orderNumber: {
        type: String,
        unique: true
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    customerInfo: {
        name: String,
        email: String,
        phone: String
    },
    items: [{
        menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
        name: String,
        image: String,
        price: Number,
        quantity: { type: Number, min: 1 },
        customizations: [{
            name: String,
            selectedOption: String,
            price: Number
        }],
        specialInstructions: String,
        subtotal: Number
    }],
    orderType: {
        type: String,
        enum: ['dine-in', 'takeaway', 'delivery'],
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled', 'refunded'],
        default: 'pending'
    },
    statusHistory: [{
        status: String,
        timestamp: { type: Date, default: Date.now },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        note: String
    }],
    deliveryAddress: {
        street: String,
        city: String,
        state: String,
        pincode: String,
        landmark: String,
        coordinates: { lat: Number, lng: Number }
    },
    tableNumber: String,
    subtotal: { type: Number, required: true },
    taxAmount: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    couponCode: String,
    coupon: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
    totalAmount: { type: Number, required: true },
    payment: {
        method: { type: String, enum: ['razorpay', 'cod', 'wallet', 'upi'], default: 'cod' },
        status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
        razorpayOrderId: String,
        razorpayPaymentId: String,
        razorpaySignature: String,
        paidAt: Date,
        refundId: String,
        refundedAt: Date,
        refundAmount: Number
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // delivery person
    estimatedDelivery: Date,
    deliveredAt: Date,
    cancelledAt: Date,
    cancellationReason: String,
    cancelledBy: { type: String, enum: ['customer', 'restaurant', 'system'] },
    specialInstructions: String,
    rating: { type: Number, min: 1, max: 5 },
    reviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Review' },
    loyaltyPointsEarned: { type: Number, default: 0 },
    isGift: { type: Boolean, default: false },
    giftMessage: String
}, { timestamps: true });

// Auto-generate order number
OrderSchema.pre('save', async function (next) {
    if (!this.orderNumber) {
        const count = await this.constructor.countDocuments();
        this.orderNumber = `SPR${Date.now().toString().slice(-6)}${(count + 1).toString().padStart(4, '0')}`;
    }
    next();
});

OrderSchema.index({ customer: 1, createdAt: -1 });
OrderSchema.index({ status: 1, orderType: 1, createdAt: -1 });
OrderSchema.index({ customer: 1, coupon: 1 });
OrderSchema.index({ orderNumber: 1 });

module.exports = mongoose.model('Order', OrderSchema);
