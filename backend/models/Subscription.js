const mongoose = require('mongoose');

const SubscriptionSchema = new mongoose.Schema({
    subscriptionNumber: { type: String, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    customerInfo: {
        name: String,
        email: String,
        phone: String
    },
    plan: {
        type: String,
        enum: ['daily', 'weekly', 'monthly'],
        required: true
    },
    mealType: {
        type: String,
        enum: ['breakfast', 'lunch', 'dinner', 'lunch+dinner', 'all-meals'],
        required: true
    },
    dietType: {
        type: String,
        enum: ['veg', 'non-veg', 'jain'],
        default: 'veg'
    },
    planDetails: {
        name: { type: String, required: true },
        mealsPerDay: { type: Number, default: 1 },
        price: { type: Number, required: true },
        originalPrice: Number,
        features: [String]
    },
    startDate: { type: Date, required: true },
    endDate: Date,
    deliveryAddress: {
        street: String,
        city: String,
        state: String,
        pincode: String,
        landmark: String
    },
    deliveryTime: {
        lunch: { type: String, default: '12:30 PM' },
        dinner: { type: String, default: '7:30 PM' },
        breakfast: { type: String, default: '8:00 AM' }
    },
    status: {
        type: String,
        enum: ['active', 'paused', 'cancelled', 'expired', 'pending'],
        default: 'pending'
    },
    pausedDates: [Date],
    skipDates: [Date],
    preferences: {
        noOnion: { type: Boolean, default: false },
        noGarlic: { type: Boolean, default: false },
        extraSpicy: { type: Boolean, default: false },
        lessOil: { type: Boolean, default: false },
        allergies: [String],
        specialNotes: String
    },
    payment: {
        totalAmount: Number,
        paidAmount: { type: Number, default: 0 },
        method: String,
        razorpaySubscriptionId: String,
        nextBillingDate: Date,
        status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' }
    },
    autoRenew: { type: Boolean, default: true },
    deliveriesCompleted: { type: Number, default: 0 },
    totalDeliveries: Number
}, { timestamps: true });

SubscriptionSchema.pre('save', async function (next) {
    if (!this.subscriptionNumber) {
        const count = await this.constructor.countDocuments();
        this.subscriptionNumber = `SUB${Date.now().toString().slice(-5)}${(count + 1).toString().padStart(3, '0')}`;
    }
    next();
});

module.exports = mongoose.model('Subscription', SubscriptionSchema);
