const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
    placeOrder, getOrders, getOrder, updateOrderStatus,
    assignDelivery, cancelOrder, getOrderStats
} = require('../controllers/orders');
const { validate, orderValidation } = require('../middleware/validate');

router.get('/stats', protect, authorize('admin'), getOrderStats);
router.route('/').get(protect, getOrders).post(protect, authorize('customer'), orderValidation, validate, placeOrder);
router.route('/:id').get(protect, getOrder);
router.put('/:id/status', protect, authorize('admin', 'kitchen', 'delivery'), updateOrderStatus);
router.put('/:id/assign', protect, authorize('admin'), assignDelivery);
router.post('/:id/cancel', protect, authorize('customer', 'admin'), cancelOrder);

module.exports = router;
