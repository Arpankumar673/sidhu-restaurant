const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getSubscriptions, createSubscription, updateSubscription, pauseSubscription, cancelSubscription } = require('../controllers/subscriptions');

router.route('/').get(protect, getSubscriptions).post(protect, authorize('customer'), createSubscription);
router.route('/:id').put(protect, updateSubscription);
router.patch('/:id/pause', protect, pauseSubscription);
router.post('/:id/cancel', protect, cancelSubscription);

module.exports = router;
