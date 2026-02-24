const Notification = require('../models/Notification');
const ErrorResponse = require('../utils/errorResponse');

exports.getNotifications = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const notifications = await Notification.find({ recipient: req.user.id })
            .sort('-createdAt').skip((page - 1) * limit).limit(limit);
        const unreadCount = await Notification.countDocuments({ recipient: req.user.id, isRead: false });
        res.status(200).json({ success: true, unreadCount, data: notifications });
    } catch (err) { next(err); }
};

exports.markAsRead = async (req, res, next) => {
    try {
        await Notification.findOneAndUpdate(
            { _id: req.params.id, recipient: req.user.id },
            { isRead: true, readAt: Date.now(), 'status.inApp': 'read' }
        );
        res.status(200).json({ success: true, message: 'Notification marked as read' });
    } catch (err) { next(err); }
};

exports.markAllAsRead = async (req, res, next) => {
    try {
        await Notification.updateMany(
            { recipient: req.user.id, isRead: false },
            { isRead: true, readAt: Date.now(), 'status.inApp': 'read' }
        );
        res.status(200).json({ success: true, message: 'All notifications marked as read' });
    } catch (err) { next(err); }
};

exports.deleteNotification = async (req, res, next) => {
    try {
        await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.user.id });
        res.status(200).json({ success: true, message: 'Notification deleted' });
    } catch (err) { next(err); }
};
