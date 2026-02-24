const express = require('express');
const router = express.Router();
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { createReservation, getReservations, getReservation, updateReservationStatus, cancelReservation } = require('../controllers/reservations');
const { validate, reservationValidation } = require('../middleware/validate');

router.route('/').get(protect, getReservations).post(optionalAuth, reservationValidation, validate, createReservation);
router.route('/:id').get(protect, getReservation);
router.put('/:id/status', protect, authorize('admin'), updateReservationStatus);
router.post('/:id/cancel', protect, cancelReservation);

module.exports = router;
