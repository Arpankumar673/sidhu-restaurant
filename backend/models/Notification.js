const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
        type: String,
        enum: [
            'order_placed', 'order_confirmed', 'order_preparing',
            'order_ready', 'order_out_for_delivery', 'order_delivered',
            'order_cancelled', 'payment_success', 'payment_failed',
            'refund_initiated', 'refund_completed', 'reservation_confirmed',
            'reservation_reminder', 'subscription_active', 'subscription_expiring',
            'promotion', 'general'
        ],
        required: true
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    data: mongoose.Schema.Types.Mixed,
    channels: {
        inApp: { type: Boolean, default: true },
        email: { type: Boolean, default: false },
        sms: { type: Boolean, default: false },
        push: { type: Boolean, default: false }
    },
    status: {
        inApp: { type: String, enum: ['sent', 'read', 'unread'], default: 'unread' },
        email: { type: String, enum: ['sent', 'failed', 'pending'], default: 'pending' },
        sms: { type: String, enum: ['sent', 'failed', 'pending'], default: 'pending' }
    },
    isRead: { type: Boolean, default: false },
    readAt: Date,
    link: String,
    priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' }
}, { timestamps: true });

NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);
