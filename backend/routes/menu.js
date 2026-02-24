const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const advancedResults = require('../middleware/advancedResults');
const MenuItem = require('../models/MenuItem');
const {
    getMenuItems, getMenuByCategory, getFeaturedItems,
    getMenuItem, createMenuItem, updateMenuItem, deleteMenuItem,
    toggleAvailability, getCategories
} = require('../controllers/menu');
const { validate, menuValidation } = require('../middleware/validate');

router.get('/featured', getFeaturedItems);
router.get('/categories', getCategories);
router.get('/category/:category', getMenuByCategory);
router.route('/').get(advancedResults(MenuItem), getMenuItems).post(protect, authorize('admin'), menuValidation, validate, createMenuItem);
router.route('/:id').get(getMenuItem).put(protect, authorize('admin'), menuValidation, validate, updateMenuItem).delete(protect, authorize('admin'), deleteMenuItem);
router.patch('/:id/availability', protect, authorize('admin', 'kitchen'), toggleAvailability);

module.exports = router;
