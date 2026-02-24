const Review = require('../models/Review');
const Order = require('../models/Order');
const ErrorResponse = require('../utils/errorResponse');

exports.getReviews = async (req, res, next) => {
    try {
        const query = { isApproved: true };
        if (req.query.menuItem) query.menuItem = req.query.menuItem;
        if (req.query.reviewType) query.reviewType = req.query.reviewType;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const reviews = await Review.find(query)
            .populate('customer', 'name avatar')
            .sort('-createdAt').skip((page - 1) * limit).limit(limit)
            .select('-__v');
        const total = await Review.countDocuments(query);

        // Aggregate rating stats
        const stats = await Review.aggregate([
            { $match: { isApproved: true } },
            {
                $group: {
                    _id: null,
                    avgRating: { $avg: '$rating' },
                    count: { $sum: 1 },
                    five: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
                    four: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
                    three: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
                    two: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
                    one: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } }
                }
            }
        ]);

        res.status(200).json({ success: true, count: reviews.length, total, stats: stats[0] || {}, data: reviews });
    } catch (err) { next(err); }
};

exports.createReview = async (req, res, next) => {
    try {
        req.body.customer = req.user.id;
        // Verify order if provided
        if (req.body.order) {
            const order = await Order.findOne({ _id: req.body.order, customer: req.user.id, status: 'delivered' });
            if (!order) return next(new ErrorResponse('You can only review delivered orders', 400));
            req.body.isVerified = true;
        }
        const review = await Review.create(req.body);
        const populated = await review.populate({ path: 'customer', select: 'name avatar' });
        // Manually delete __v since .populate() on a newly created doc returns it
        const reviewObj = populated.toObject();
        delete reviewObj.__v;
        res.status(201).json({ success: true, data: reviewObj });
    } catch (err) { next(err); }
};

exports.updateReview = async (req, res, next) => {
    try {
        let review = await Review.findById(req.params.id);
        if (!review) return next(new ErrorResponse('Review not found', 404));
        if (review.customer.toString() !== req.user.id && req.user.role !== 'admin') {
            return next(new ErrorResponse('Not authorized', 403));
        }
        review = await Review.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).select('-__v');
        res.status(200).json({ success: true, data: review });
    } catch (err) { next(err); }
};

exports.deleteReview = async (req, res, next) => {
    try {
        const review = await Review.findById(req.params.id);
        if (!review) return next(new ErrorResponse('Review not found', 404));
        if (review.customer.toString() !== req.user.id && req.user.role !== 'admin') {
            return next(new ErrorResponse('Not authorized', 403));
        }
        await review.deleteOne();
        res.status(200).json({ success: true, message: 'Review deleted' });
    } catch (err) { next(err); }
};

exports.addRestaurantReply = async (req, res, next) => {
    try {
        const review = await Review.findByIdAndUpdate(req.params.id, {
            restaurantReply: { comment: req.body.comment, repliedAt: Date.now(), repliedBy: req.user.id }
        }, { new: true });
        res.status(200).json({ success: true, data: review });
    } catch (err) { next(err); }
};

exports.toggleFeature = async (req, res, next) => {
    try {
        const review = await Review.findById(req.params.id);
        if (!review) return next(new ErrorResponse('Review not found', 404));
        review.isFeatured = !review.isFeatured;
        await review.save();
        res.status(200).json({ success: true, data: review });
    } catch (err) { next(err); }
};
