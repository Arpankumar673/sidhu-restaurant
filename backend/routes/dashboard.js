const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getDashboardStats, getKitchenDashboard, getDeliveryDashboard, getAllUsers, updateUserRole } = require('../controllers/dashboard');

router.get('/stats', protect, authorize('admin'), getDashboardStats);
router.get('/kitchen', protect, authorize('admin', 'kitchen'), getKitchenDashboard);
router.get('/delivery', protect, authorize('admin', 'delivery'), getDeliveryDashboard);
router.get('/users', protect, authorize('admin'), getAllUsers);
router.put('/users/:id/role', protect, authorize('admin'), updateUserRole);

module.exports = router;
