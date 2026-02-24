const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Coupon = require('../models/Coupon');
const ErrorResponse = require('../utils/errorResponse');
const { sendEmail, emailTemplates } = require('../utils/sendEmail');

// Helper: create notification
const createNotification = async (recipientId, type, title, message, data = {}) => {
    try {
        await Notification.create({ recipient: recipientId, type, title, message, data });
    } catch (err) { console.log('Notification error:', err.message); }
};

// @desc    Place order
// @route   POST /api/v1/orders
// @access  Private (Customer)
exports.placeOrder = async (req, res, next) => {
    try {
        const { items, orderType, deliveryAddress, tableNumber, payment, specialInstructions, couponCode } = req.body;

        if (!items || items.length === 0) {
            return next(new ErrorResponse('Please add items to your order', 400));
        }

        // Validate and enrich items
        let subtotal = 0;
        const enrichedItems = [];
        for (const item of items) {
            if (!item.quantity || item.quantity <= 0) {
                return next(new ErrorResponse('Quantity must be at least 1', 400));
            }
            const menuItem = await MenuItem.findById(item.menuItem);
            if (!menuItem || !menuItem.isAvailable) {
                return next(new ErrorResponse(`Item "${item.name || item.menuItem}" is not available`, 400));
            }
            const itemSubtotal = menuItem.price * item.quantity;
            subtotal += itemSubtotal;
            enrichedItems.push({
                menuItem: menuItem._id,
                name: menuItem.name,
                image: menuItem.image,
                price: menuItem.price,
                quantity: item.quantity,
                customizations: item.customizations || [],
                specialInstructions: item.specialInstructions,
                subtotal: itemSubtotal
            });
        }

        const taxRate = 0.05; // 5% GST
        const taxAmount = Math.round(subtotal * taxRate);
        const deliveryFee = orderType === 'delivery' ? (subtotal >= 500 ? 0 : 40) : 0;

        // Handle Coupon logic from DB
        let discount = 0;
        let couponId = null;
        if (couponCode) {
            const coupon = await Coupon.findOne({ code: couponCode, isActive: true, expiryDate: { $gt: Date.now() } });
            if (coupon) {
                // Check per-user limit
                const userUsageCount = await Order.countDocuments({ customer: req.user.id, coupon: coupon._id, status: { $ne: 'cancelled' } });

                if (subtotal >= coupon.minOrderAmount && coupon.usageCount < coupon.usageLimit && userUsageCount < coupon.maxUsagePerUser) {
                    if (coupon.discountType === 'percent') {
                        discount = Math.round(subtotal * (coupon.discountAmount / 100));
                        if (coupon.maxDiscount && discount > coupon.maxDiscount) discount = coupon.maxDiscount;
                    } else {
                        discount = coupon.discountAmount;
                    }
                    couponId = coupon._id;
                    // Atomic increment
                    await Coupon.findByIdAndUpdate(coupon._id, { $inc: { usageCount: 1 } });
                } else {
                    return next(new ErrorResponse('Coupon limit reached or invalid for this order', 400));
                }
            } else {
                return next(new ErrorResponse('Invalid or expired coupon', 400));
            }
        }

        const totalAmount = subtotal + taxAmount + deliveryFee - discount;

        const order = await Order.create({
            customer: req.user.id,
            customerInfo: { name: req.user.name, email: req.user.email, phone: req.user.phone },
            items: enrichedItems,
            orderType,
            deliveryAddress,
            tableNumber,
            subtotal,
            taxAmount,
            deliveryFee,
            discount,
            couponCode,
            coupon: couponId,
            totalAmount,
            payment: { method: payment?.method || 'cod', status: payment?.method === 'cod' ? 'pending' : 'pending' },
            specialInstructions,
            statusHistory: [{ status: 'pending', note: 'Order placed by customer' }]
        });

        // Update menu item order counts
        for (const item of enrichedItems) {
            await MenuItem.findByIdAndUpdate(item.menuItem, { $inc: { totalOrders: item.quantity } });
        }

        // Update user stats
        await User.findByIdAndUpdate(req.user.id, {
            $inc: { totalOrders: 1, totalSpent: totalAmount, loyaltyPoints: Math.floor(totalAmount / 10) }
        });

        // Send notification
        await createNotification(req.user.id, 'order_placed', 'Order Placed! 🍛',
            `Your order #${order.orderNumber} has been placed successfully.`, { orderId: order._id });

        // Send confirmation email
        try {
            await sendEmail({ email: req.user.email, subject: `Order Confirmed - #${order.orderNumber}`, html: emailTemplates.orderConfirmation(order) });
        } catch (e) { }

        const populatedOrder = await Order.findById(order._id).populate('items.menuItem', 'name image').select('-__v');
        res.status(201).json({ success: true, data: populatedOrder });
    } catch (err) { next(err); }
};

// @desc    Get all orders (admin/kitchen/delivery)
// @route   GET /api/v1/orders
// @access  Private
exports.getOrders = async (req, res, next) => {
    try {
        let query = {};
        if (req.user.role === 'customer') query.customer = req.user.id;
        if (req.user.role === 'delivery') query.assignedTo = req.user.id;
        if (req.query.status) query.status = req.query.status;
        if (req.query.orderType) query.orderType = req.query.orderType;

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const orders = await Order.find(query)
            .populate('customer', 'name email phone')
            .populate('assignedTo', 'name phone')
            .sort('-createdAt').skip(skip).limit(limit)
            .select('-__v');
        const total = await Order.countDocuments(query);

        res.status(200).json({ success: true, count: orders.length, total, pages: Math.ceil(total / limit), data: orders });
    } catch (err) { next(err); }
};

// @desc    Get single order
// @route   GET /api/v1/orders/:id
// @access  Private
exports.getOrder = async (req, res, next) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('customer', 'name email phone')
            .populate('items.menuItem', 'name image category')
            .populate('assignedTo', 'name phone')
            .select('-__v');

        if (!order) return next(new ErrorResponse('Order not found', 404));
        if (req.user.role === 'customer' && order.customer._id.toString() !== req.user.id) {
            return next(new ErrorResponse('Not authorized to view this order', 403));
        }
        res.status(200).json({ success: true, data: order });
    } catch (err) { next(err); }
};

// @desc    Update order status
// @route   PUT /api/v1/orders/:id/status
// @access  Private (Admin, Kitchen, Delivery)
exports.updateOrderStatus = async (req, res, next) => {
    try {
        const { status, note } = req.body;
        const order = await Order.findById(req.params.id);
        if (!order) return next(new ErrorResponse('Order not found', 404));

        // Role-based transition restrictions
        const rolePermissions = {
            kitchen: ['confirmed', 'preparing', 'ready'],
            delivery: ['out_for_delivery', 'delivered'],
            admin: ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled']
        };

        if (req.user.role !== 'admin' && (!rolePermissions[req.user.role] || !rolePermissions[req.user.role].includes(status))) {
            return next(new ErrorResponse(`Your role (${req.user.role}) is not authorized to set status to ${status}`, 403));
        }

        const validTransitions = {
            pending: ['confirmed', 'cancelled'],
            confirmed: ['preparing', 'cancelled'],
            preparing: ['ready'],
            ready: ['out_for_delivery', 'delivered'],
            out_for_delivery: ['delivered', 'cancelled'],
        };

        if (validTransitions[order.status] && !validTransitions[order.status].includes(status)) {
            return next(new ErrorResponse(`Cannot transition from ${order.status} to ${status}`, 400));
        }

        order.status = status;
        order.statusHistory.push({ status, updatedBy: req.user.id, note });
        if (status === 'delivered') order.deliveredAt = Date.now();
        if (status === 'cancelled') { order.cancelledAt = Date.now(); order.cancelledBy = req.user.role; }

        await order.save();

        // Notify customer
        const notifMessages = {
            confirmed: { title: 'Order Confirmed ✅', msg: `Your order #${order.orderNumber} is confirmed!` },
            preparing: { title: 'Order Being Prepared 👨‍🍳', msg: `Your order #${order.orderNumber} is being prepared.` },
            ready: { title: 'Order Ready! 🍛', msg: `Your order #${order.orderNumber} is ready for pickup!` },
            out_for_delivery: { title: 'Out for Delivery 🚴', msg: `Your order #${order.orderNumber} is on its way!` },
            delivered: { title: 'Delivered! 🎉', msg: `Your order #${order.orderNumber} has been delivered. Enjoy!` },
            cancelled: { title: 'Order Cancelled', msg: `Your order #${order.orderNumber} has been cancelled.` },
        };
        if (notifMessages[status]) {
            await createNotification(order.customer, `order_${status}`, notifMessages[status].title, notifMessages[status].msg, { orderId: order._id });
        }

        const updatedOrder = await Order.findById(order._id).select('-__v');
        res.status(200).json({ success: true, data: updatedOrder });
    } catch (err) { next(err); }
};

// @desc    Assign delivery person
// @route   PUT /api/v1/orders/:id/assign
// @access  Private (Admin)
exports.assignDelivery = async (req, res, next) => {
    try {
        const { deliveryPersonId } = req.body;
        const deliveryPerson = await User.findOne({ _id: deliveryPersonId, role: 'delivery' });
        if (!deliveryPerson) return next(new ErrorResponse('Delivery person not found', 404));

        const order = await Order.findByIdAndUpdate(req.params.id,
            { assignedTo: deliveryPersonId, estimatedDelivery: new Date(Date.now() + 45 * 60 * 1000) },
            { new: true }
        ).populate('assignedTo', 'name phone').select('-__v');

        res.status(200).json({ success: true, data: order });
    } catch (err) { next(err); }
};

// @desc    Cancel order with refund initiation
// @route   POST /api/v1/orders/:id/cancel
// @access  Private (Customer)
exports.cancelOrder = async (req, res, next) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return next(new ErrorResponse('Order not found', 404));
        if (order.customer.toString() !== req.user.id) return next(new ErrorResponse('Not authorized', 403));
        if (['delivered', 'cancelled', 'refunded'].includes(order.status)) {
            return next(new ErrorResponse(`Order cannot be cancelled in ${order.status} state`, 400));
        }

        const cancellableStatuses = ['pending', 'confirmed'];
        if (!cancellableStatuses.includes(order.status)) {
            return next(new ErrorResponse('Order cannot be cancelled at this stage. Please contact support.', 400));
        }

        order.status = 'cancelled';
        order.cancelledAt = Date.now();
        order.cancelledBy = 'customer';
        order.cancellationReason = req.body.reason;
        order.statusHistory.push({ status: 'cancelled', note: `Cancelled by customer: ${req.body.reason}`, updatedBy: req.user.id });

        // Initiate refund if paid
        if (order.payment.status === 'paid') {
            order.status = 'refunded';
            order.payment.refundedAt = Date.now();
            order.payment.refundAmount = order.totalAmount;
            // Razorpay refund would be called here
        }

        await order.save();
        await createNotification(req.user.id, 'order_cancelled', 'Order Cancelled', `Order #${order.orderNumber} cancelled.`);
        const updatedOrder = await Order.findById(order._id).select('-__v');
        res.status(200).json({ success: true, message: 'Order cancelled successfully', data: updatedOrder });
    } catch (err) { next(err); }
};

// @desc    Get order statistics (admin dashboard)
// @route   GET /api/v1/orders/stats
// @access  Private (Admin)
exports.getOrderStats = async (req, res, next) => {
    try {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const [totalOrders, todayOrders, revenue, statusBreakdown] = await Promise.all([
            Order.countDocuments({}),
            Order.countDocuments({ createdAt: { $gte: today } }),
            Order.aggregate([{ $match: { 'payment.status': 'paid' } }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
            Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
        ]);
        res.status(200).json({ success: true, data: { totalOrders, todayOrders, totalRevenue: revenue[0]?.total || 0, statusBreakdown } });
    } catch (err) { next(err); }
};
