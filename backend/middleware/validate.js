const { validationResult, body } = require('express-validator');
const ErrorResponse = require('../utils/errorResponse');

exports.validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const message = errors.array().map(err => err.msg).join(', ');
        return next(new ErrorResponse(message, 400));
    }
    next();
};

exports.registerValidation = [
    body('name').notEmpty().withMessage('Name is required').trim(),
    body('email').isEmail().withMessage('Invalid email address').normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number and one special character'),
    body('phone').matches(/^[6-9]\d{9}$/).withMessage('Invalid Indian mobile number')
];

exports.loginValidation = [
    body('email').isEmail().withMessage('Invalid email address'),
    body('password').notEmpty().withMessage('Password is required')
];

exports.orderValidation = [
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
    body('items.*.menuItem').isMongoId().withMessage('Invalid menu item ID'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('orderType').isIn(['dine-in', 'takeaway', 'delivery']).withMessage('Invalid order type')
];

exports.reservationValidation = [
    body('customerInfo.name').notEmpty().withMessage('Name is required'),
    body('customerInfo.email').isEmail().withMessage('Invalid email address'),
    body('customerInfo.phone').matches(/^[6-9]\d{9}$/).withMessage('Invalid Indian mobile number'),
    body('date').isISO8601().withMessage('Invalid date format'),
    body('time').notEmpty().withMessage('Time is required'),
    body('partySize').isInt({ min: 1, max: 30 }).withMessage('Party size must be between 1 and 30')
];

exports.menuValidation = [
    body('name').notEmpty().withMessage('Menu item name is required').trim(),
    body('category').isIn([
        'Starters', 'Breads', 'Dal & Curries', 'Rice & Biryani',
        'Tandoor', 'Paneer Specials', 'Non-Veg Specials', 'Thali',
        'Desserts', 'Beverages', 'Tiffin Specials'
    ]).withMessage('Invalid category'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('description').notEmpty().withMessage('Description is required')
];
