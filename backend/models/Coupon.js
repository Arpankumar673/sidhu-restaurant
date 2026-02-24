const mongoose = require('mongoose');

const CouponSchema = new mongoose.Schema({
    code: {
        type: String,
        required: [true, 'Coupon code is required'],
        unique: true,
        uppercase: true,
        trim: true
    },
    description: String,
    discountType: {
        type: String,
        enum: ['percent', 'fixed'],
        default: 'percent'
    },
    discountAmount: {
        type: Number,
        required: [true, 'Discount amount is required']
    },
    minOrderAmount: {
        type: Number,
        default: 0
    },
    minItemsCount: {
        type: Number,
        default: 0
    },
    maxDiscount: {
        type: Number // For 'percent' type
    },
    expiryDate: {
        type: Date,
        required: [true, 'Expiry date is required']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    usageLimit: {
        type: Number,
        default: 100
    },
    usageCount: {
        type: Number,
        default: 0
    },
    maxUsagePerUser: {
        type: Number,
        default: 1
    }
}, { timestamps: true });

CouponSchema.index({ code: 1, isActive: 1, expiryDate: 1 });

module.exports = mongoose.model('Coupon', CouponSchema);
