const mongoose = require('mongoose');

const ReservationSchema = new mongoose.Schema({
    reservationNumber: { type: String, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    customerInfo: {
        name: { type: String, required: [true, 'Name is required'] },
        email: { type: String, required: [true, 'Email is required'] },
        phone: { type: String, required: [true, 'Phone is required'] }
    },
    date: { type: Date, required: [true, 'Date is required'] },
    time: { type: String, required: [true, 'Time is required'] },
    partySize: { type: Number, required: [true, 'Party size is required'], min: 1, max: 30 },
    tableNumber: String,
    tableArea: {
        type: String,
        enum: ['indoor', 'outdoor', 'rooftop', 'private-dining', 'bar'],
        default: 'indoor'
    },
    occasion: {
        type: String,
        enum: ['birthday', 'anniversary', 'business', 'date', 'family', 'other'],
        default: 'other'
    },
    specialRequests: String,
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no-show'],
        default: 'pending'
    },
    deposit: {
        required: { type: Boolean, default: false },
        amount: { type: Number, default: 0 },
        paid: { type: Boolean, default: false },
        paymentId: String
    },
    confirmationSent: { type: Boolean, default: false },
    reminderSent: { type: Boolean, default: false },
    cancelledAt: Date,
    cancellationReason: String,
    staffNotes: String
}, { timestamps: true });

ReservationSchema.pre('save', async function (next) {
    if (!this.reservationNumber) {
        const count = await this.constructor.countDocuments();
        this.reservationNumber = `RES${Date.now().toString().slice(-5)}${(count + 1).toString().padStart(3, '0')}`;
    }
    next();
});

module.exports = mongoose.model('Reservation', ReservationSchema);
