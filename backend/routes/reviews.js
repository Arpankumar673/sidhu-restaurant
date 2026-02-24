const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getReviews, createReview, updateReview, deleteReview, addRestaurantReply, toggleFeature } = require('../controllers/reviews');

router.route('/').get(getReviews).post(protect, authorize('customer'), createReview);
router.route('/:id')
    .put(protect, updateReview)
    .delete(protect, deleteReview);

router.put('/:id/reply', protect, authorize('admin'), addRestaurantReply);
router.patch('/:id/feature', protect, authorize('admin'), toggleFeature);

module.exports = router;
