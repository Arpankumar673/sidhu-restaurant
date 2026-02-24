const Reservation = require('../models/Reservation');
const Notification = require('../models/Notification');
const ErrorResponse = require('../utils/errorResponse');
const { sendEmail, emailTemplates } = require('../utils/sendEmail');

exports.createReservation = async (req, res, next) => {
    try {
        const reservationDate = new Date(req.body.date);
        if (reservationDate < new Date().setHours(0, 0, 0, 0)) {
            return next(new ErrorResponse('Reservation date cannot be in the past', 400));
        }

        const reservation = await Reservation.create({
            ...req.body,
            customer: req.user ? req.user.id : undefined
        });

        // Send confirmation email
        try {
            await sendEmail({
                email: reservation.customerInfo.email,
                subject: `Reservation Confirmed - #${reservation.reservationNumber}`,
                html: emailTemplates.reservationConfirmation(reservation)
            });
            reservation.confirmationSent = true;
            await reservation.save();
        } catch (e) { }

        if (req.user) {
            await Notification.create({
                recipient: req.user.id, type: 'reservation_confirmed',
                title: 'Table Reserved! 🍽️',
                message: `Your table for ${reservation.partySize} on ${new Date(reservation.date).toLocaleDateString('en-IN')} at ${reservation.time} is confirmed.`
            });
        }

        res.status(201).json({ success: true, data: reservation });
    } catch (err) { next(err); }
};

exports.getReservations = async (req, res, next) => {
    try {
        let query = {};
        if (req.user.role === 'customer') query.customer = req.user.id;
        if (req.query.status) query.status = req.query.status;
        if (req.query.date) {
            const date = new Date(req.query.date);
            query.date = { $gte: date, $lt: new Date(date.getTime() + 86400000) };
        }
        const reservations = await Reservation.find(query)
            .populate('customer', 'name email')
            .sort('-createdAt')
            .select('-__v');
        res.status(200).json({ success: true, count: reservations.length, data: reservations });
    } catch (err) { next(err); }
};

exports.getReservation = async (req, res, next) => {
    try {
        const reservation = await Reservation.findById(req.params.id)
            .populate('customer', 'name email phone')
            .select('-__v');
        if (!reservation) return next(new ErrorResponse('Reservation not found', 404));
        res.status(200).json({ success: true, data: reservation });
    } catch (err) { next(err); }
};

exports.updateReservationStatus = async (req, res, next) => {
    try {
        const reservation = await Reservation.findByIdAndUpdate(req.params.id,
            { status: req.body.status, staffNotes: req.body.staffNotes },
            { new: true, runValidators: true }
        ).select('-__v');
        if (!reservation) return next(new ErrorResponse('Reservation not found', 404));
        res.status(200).json({ success: true, data: reservation });
    } catch (err) { next(err); }
};

exports.cancelReservation = async (req, res, next) => {
    try {
        const reservation = await Reservation.findById(req.params.id);
        if (!reservation) return next(new ErrorResponse('Reservation not found', 404));
        if (req.user.role === 'customer' && reservation.customer?.toString() !== req.user.id) {
            return next(new ErrorResponse('Not authorized', 403));
        }
        reservation.status = 'cancelled';
        reservation.cancelledAt = Date.now();
        reservation.cancellationReason = req.body.reason;
        await reservation.save();
        res.status(200).json({ success: true, message: 'Reservation cancelled', data: reservation });
    } catch (err) { next(err); }
};
