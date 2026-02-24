const MenuItem = require('../models/MenuItem');
const ErrorResponse = require('../utils/errorResponse');

// @desc    Get all menu items
// @route   GET /api/v1/menu
// @access  Public
exports.getMenuItems = async (req, res, next) => {
    try {
        res.status(200).json(res.advancedResults);
    } catch (err) { next(err); }
};

// @desc    Get menu by category
// @route   GET /api/v1/menu/category/:category
// @access  Public
exports.getMenuByCategory = async (req, res, next) => {
    try {
        const items = await MenuItem.find({ category: req.params.category, isAvailable: true }).sort('sortOrder').select('-__v');
        res.status(200).json({ success: true, count: items.length, data: items });
    } catch (err) { next(err); }
};

// @desc    Get featured menu items
// @route   GET /api/v1/menu/featured
// @access  Public
exports.getFeaturedItems = async (req, res, next) => {
    try {
        const items = await MenuItem.find({ isFeatured: true, isAvailable: true }).limit(8).select('-__v');
        res.status(200).json({ success: true, count: items.length, data: items });
    } catch (err) { next(err); }
};

// @desc    Get single menu item
// @route   GET /api/v1/menu/:id
// @access  Public
exports.getMenuItem = async (req, res, next) => {
    try {
        const item = await MenuItem.findById(req.params.id).select('-__v');
        if (!item) return next(new ErrorResponse(`Menu item not found with id ${req.params.id}`, 404));
        res.status(200).json({ success: true, data: item });
    } catch (err) { next(err); }
};

// @desc    Create menu item
// @route   POST /api/v1/menu
// @access  Private (Admin)
exports.createMenuItem = async (req, res, next) => {
    try {
        req.body.createdBy = req.user.id;
        const item = await MenuItem.create(req.body);
        res.status(201).json({ success: true, data: item });
    } catch (err) { next(err); }
};

// @desc    Update menu item
// @route   PUT /api/v1/menu/:id
// @access  Private (Admin)
exports.updateMenuItem = async (req, res, next) => {
    try {
        const item = await MenuItem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).select('-__v');
        if (!item) return next(new ErrorResponse(`Menu item not found with id ${req.params.id}`, 404));
        res.status(200).json({ success: true, data: item });
    } catch (err) { next(err); }
};

// @desc    Delete menu item
// @route   DELETE /api/v1/menu/:id
// @access  Private (Admin)
exports.deleteMenuItem = async (req, res, next) => {
    try {
        const item = await MenuItem.findByIdAndDelete(req.params.id);
        if (!item) return next(new ErrorResponse(`Menu item not found with id ${req.params.id}`, 404));
        res.status(200).json({ success: true, message: 'Menu item deleted' });
    } catch (err) { next(err); }
};

// @desc    Toggle availability
// @route   PATCH /api/v1/menu/:id/availability
// @access  Private (Admin, Kitchen)
exports.toggleAvailability = async (req, res, next) => {
    try {
        const item = await MenuItem.findById(req.params.id);
        if (!item) return next(new ErrorResponse('Menu item not found', 404));
        item.isAvailable = !item.isAvailable;
        await item.save();
        res.status(200).json({ success: true, data: item });
    } catch (err) { next(err); }
};

// @desc    Get all categories with counts
// @route   GET /api/v1/menu/categories
// @access  Public
exports.getCategories = async (req, res, next) => {
    try {
        const categories = await MenuItem.aggregate([
            { $match: { isAvailable: true } },
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);
        res.status(200).json({ success: true, data: categories });
    } catch (err) { next(err); }
};
