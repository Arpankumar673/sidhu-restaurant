const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { createRazorpayOrder, verifyPayment, initiateRefund, getPaymentConfig } = require('../controllers/payments');

router.get('/config', getPaymentConfig);
router.post('/create-order', protect, createRazorpayOrder);
router.post('/verify', protect, verifyPayment);
router.post('/refund/:orderId', protect, authorize('admin'), initiateRefund);

module.exports = router;
