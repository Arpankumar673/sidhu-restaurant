const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
    reviewType: {
        type: String,
        enum: ['restaurant', 'food', 'delivery'],
        default: 'restaurant'
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, maxlength: 100 },
    comment: { type: String, required: true, maxlength: 1000 },
    images: [String],
    foodRating: { type: Number, min: 1, max: 5 },
    serviceRating: { type: Number, min: 1, max: 5 },
    ambianceRating: { type: Number, min: 1, max: 5 },
    deliveryRating: { type: Number, min: 1, max: 5 },
    valueForMoney: { type: Number, min: 1, max: 5 },
    isVerified: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    restaurantReply: {
        comment: String,
        repliedAt: Date,
        repliedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    },
    platform: {
        type: String,
        enum: ['website', 'google', 'zomato', 'swiggy'],
        default: 'website'
    }
}, { timestamps: true });

ReviewSchema.index({ menuItem: 1, isApproved: 1 });
ReviewSchema.index({ customer: 1 });

// Static method to update menu item rating
ReviewSchema.statics.getAvgRating = async function (menuItemId) {
    const obj = await this.aggregate([
        { $match: { menuItem: menuItemId, isApproved: true } },
        { $group: { _id: '$menuItem', averageRating: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]);
    try {
        if (obj[0]) {
            await mongoose.model('MenuItem').findByIdAndUpdate(menuItemId, {
                'rating.average': Math.round(obj[0].averageRating * 10) / 10,
                'rating.count': obj[0].count
            });
        }
    } catch (err) {
        console.error(err);
    }
};

ReviewSchema.post('save', function () {
    if (this.menuItem) this.constructor.getAvgRating(this.menuItem);
});

module.exports = mongoose.model('Review', ReviewSchema);
