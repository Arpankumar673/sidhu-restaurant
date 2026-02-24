const User = require('../models/User');
const Order = require('../models/Order');
const Reservation = require('../models/Reservation');
const MenuItem = require('../models/MenuItem');
const Review = require('../models/Review');
const Subscription = require('../models/Subscription');

// @desc    Get admin dashboard stats with faceted aggregation
// @route   GET /api/v1/dashboard/stats
// @access  Private (Admin)
exports.getDashboardStats = async (req, res, next) => {
    try {
        const now = new Date();
        const startOfToday = new Date(now.setHours(0, 0, 0, 0));
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        // Pagination for recent orders list
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const [stats] = await Order.aggregate([
            {
                $facet: {
                    // Overall KPIs - Use $match early to benefit from indexes
                    "kpis": [
                        {
                            $group: {
                                _id: null,
                                totalRevenue: { $sum: { $cond: [{ $eq: ["$payment.status", "paid"] }, "$totalAmount", 0] } },
                                totalOrders: { $sum: 1 },
                                guestOrders: { $sum: { $cond: [{ $exists: ["$customer", false] }, 1, 0] } }
                            }
                        }
                    ],
                    // Date Bound Stats (Today, Week, Month)
                    "timeBoundMetrics": [
                        {
                            $group: {
                                _id: null,
                                todayRevenue: { $sum: { $cond: [{ $and: [{ $gte: ["$createdAt", startOfToday] }, { $eq: ["$payment.status", "paid"] }] }, "$totalAmount", 0] } },
                                todayOrders: { $sum: { $cond: [{ $gte: ["$createdAt", startOfToday] }, 1, 0] } },
                                weekRevenue: { $sum: { $cond: [{ $and: [{ $gte: ["$createdAt", startOfWeek] }, { $eq: ["$payment.status", "paid"] }] }, "$totalAmount", 0] } },
                                monthRevenue: { $sum: { $cond: [{ $and: [{ $gte: ["$createdAt", startOfMonth] }, { $eq: ["$payment.status", "paid"] }] }, "$totalAmount", 0] } }
                            }
                        }
                    ],
                    // Status Breakdown (for Charting)
                    "statusStats": [
                        { $group: { _id: "$status", count: { $sum: 1 } } }
                    ],
                    // Recent Orders with Pagination
                    "recentOrders": [
                        { $sort: { createdAt: -1 } },
                        { $skip: skip },
                        { $limit: limit },
                        {
                            $lookup: {
                                from: 'users',
                                localField: 'customer',
                                foreignField: '_id',
                                as: 'customerDetails'
                            }
                        },
                        { $unwind: { path: '$customerDetails', preserveNullAndEmptyArrays: true } },
                        {
                            $project: {
                                orderNumber: 1,
                                totalAmount: 1,
                                status: 1,
                                createdAt: 1,
                                customerName: '$customerDetails.name'
                            }
                        }
                    ],
                    "totalRecentCount": [
                        { $count: "count" }
                    ]
                }
            }
        ]);

        // Defensive format check
        const kpis = stats.kpis[0] || { totalRevenue: 0, totalOrders: 0, guestOrders: 0 };
        const timeMetrics = stats.timeBoundMetrics[0] || { todayRevenue: 0, todayOrders: 0, weekRevenue: 0, monthRevenue: 0 };

        res.status(200).json({
            success: true,
            data: {
                summary: {
                    totalRevenue: kpis.totalRevenue,
                    totalOrders: kpis.totalOrders,
                    todayOrders: timeMetrics.todayOrders,
                    todayRevenue: timeMetrics.todayRevenue,
                    weekRevenue: timeMetrics.weekRevenue,
                    monthRevenue: timeMetrics.monthRevenue
                },
                statusDistribution: stats.statusStats,
                recentOrders: {
                    list: stats.recentOrders,
                    total: stats.totalRecentCount[0]?.count || 0,
                    page,
                    limit
                }
            }
        });
    } catch (err) { next(err); }
};

// @desc    Get kitchen dashboard
// @route   GET /api/v1/dashboard/kitchen
// @access  Private (Kitchen, Admin)
exports.getKitchenDashboard = async (req, res, next) => {
    try {
        const activeOrders = await Order.find({
            status: { $in: ['confirmed', 'preparing'] },
            orderType: { $in: ['dine-in', 'takeaway', 'delivery'] }
        }).populate('customer', 'name').sort('createdAt');

        const readyOrders = await Order.find({ status: 'ready' }).populate('customer', 'name').sort('createdAt');

        res.status(200).json({ success: true, data: { activeOrders, readyOrders } });
    } catch (err) { next(err); }
};

// @desc    Get delivery dashboard
// @route   GET /api/v1/dashboard/delivery
// @access  Private (Delivery, Admin)
exports.getDeliveryDashboard = async (req, res, next) => {
    try {
        const myOrders = await Order.find({
            assignedTo: req.user.id,
            status: { $in: ['out_for_delivery', 'ready'] }
        }).populate('customer', 'name phone').sort('createdAt');

        const availableOrders = await Order.find({
            status: 'ready',
            orderType: 'delivery',
            assignedTo: { $exists: false }
        }).sort('createdAt');

        const todayDeliveries = await Order.countDocuments({
            assignedTo: req.user.id,
            status: 'delivered',
            deliveredAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
        });

        res.status(200).json({ success: true, data: { myOrders, availableOrders, todayDeliveries } });
    } catch (err) { next(err); }
};

// @desc    Get all users (admin)
// @route   GET /api/v1/dashboard/users
// @access  Private (Admin)
exports.getAllUsers = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const query = {};
        if (req.query.role) query.role = req.query.role;
        if (req.query.search) query.$or = [
            { name: { $regex: req.query.search, $options: 'i' } },
            { email: { $regex: req.query.search, $options: 'i' } }
        ];
        const users = await User.find(query).sort('-createdAt').skip((page - 1) * limit).limit(limit);
        const total = await User.countDocuments(query);
        res.status(200).json({ success: true, count: users.length, total, data: users });
    } catch (err) { next(err); }
};

exports.updateUserRole = async (req, res, next) => {
    try {
        const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true });
        if (!user) return next(new ErrorResponse('User not found', 404));
        res.status(200).json({ success: true, data: user });
    } catch (err) { next(err); }
};
