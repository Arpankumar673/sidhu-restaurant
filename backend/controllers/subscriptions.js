const Subscription = require('../models/Subscription');
const ErrorResponse = require('../utils/errorResponse');
const { sendEmail } = require('../utils/sendEmail');

exports.getSubscriptions = async (req, res, next) => {
    try {
        const query = req.user.role === 'customer' ? { customer: req.user.id } : {};
        if (req.query.status) query.status = req.query.status;
        const subs = await Subscription.find(query).populate('customer', 'name email phone').sort('-createdAt');
        res.status(200).json({ success: true, count: subs.length, data: subs });
    } catch (err) { next(err); }
};

exports.createSubscription = async (req, res, next) => {
    try {
        const plans = {
            'daily-lunch': { name: 'Daily Lunch', mealsPerDay: 1, price: 150, features: ['1 Dal', '3 Rotis', 'Rice', 'Salad', 'Pickle'] },
            'daily-lunch+dinner': { name: 'Lunch + Dinner', mealsPerDay: 2, price: 280, features: ['2 Dals', '6 Rotis', 'Rice', 'Salad', 'Dessert'] },
            'daily-all-meals': { name: 'All Meals', mealsPerDay: 3, price: 400, features: ['Breakfast', 'Lunch', 'Dinner', 'Snacks'] },
            'weekly-lunch': { name: 'Weekly Lunch', mealsPerDay: 1, price: 950, features: ['1 Dal', '3 Rotis', 'Rice', 'Salad', 'Pickle'] },
            'monthly-lunch': { name: 'Monthly Lunch', mealsPerDay: 1, price: 3500, features: ['1 Dal', '3 Rotis', 'Rice', 'Salad', 'Pickle', 'Special Sunday Meal'] },
        };
        const planKey = `${req.body.plan}-${req.body.mealType}`;
        const planDetails = plans[planKey] || { name: req.body.planName, mealsPerDay: 1, price: req.body.price };

        const endDate = new Date(req.body.startDate);
        if (req.body.plan === 'daily') endDate.setDate(endDate.getDate() + 1);
        else if (req.body.plan === 'weekly') endDate.setDate(endDate.getDate() + 7);
        else if (req.body.plan === 'monthly') endDate.setMonth(endDate.getMonth() + 1);

        const subscription = await Subscription.create({
            ...req.body, customer: req.user.id,
            customerInfo: { name: req.user.name, email: req.user.email, phone: req.user.phone },
            planDetails,
            endDate,
            status: 'pending',
            payment: { totalAmount: planDetails.price, method: req.body.paymentMethod }
        });

        try {
            await sendEmail({
                email: req.user.email,
                subject: `Tiffin Subscription Activated - #${subscription.subscriptionNumber}`,
                html: `<div style="font-family:Arial;background:#1a0a00;color:#fff;padding:30px;border-radius:12px;">
          <h1 style="color:#d4a017;">🍛 Sidhu Punjabi Restaurant</h1>
          <h2>Subscription #${subscription.subscriptionNumber} Activated!</h2>
          <p>Plan: <strong>${planDetails.name}</strong></p>
          <p>Starts: <strong>${new Date(req.body.startDate).toLocaleDateString('en-IN')}</strong></p>
          <p>Amount: <strong>₹${planDetails.price}</strong></p>
        </div>`
            });
        } catch (e) { }

        res.status(201).json({ success: true, data: subscription });
    } catch (err) { next(err); }
};

exports.updateSubscription = async (req, res, next) => {
    try {
        const sub = await Subscription.findOneAndUpdate(
            { _id: req.params.id, customer: req.user.id },
            req.body, { new: true }
        );
        if (!sub) return next(new ErrorResponse('Subscription not found', 404));
        res.status(200).json({ success: true, data: sub });
    } catch (err) { next(err); }
};

exports.pauseSubscription = async (req, res, next) => {
    try {
        const sub = await Subscription.findOne({ _id: req.params.id, customer: req.user.id });
        if (!sub) return next(new ErrorResponse('Subscription not found', 404));
        sub.status = sub.status === 'paused' ? 'active' : 'paused';
        await sub.save();
        res.status(200).json({ success: true, message: `Subscription ${sub.status}`, data: sub });
    } catch (err) { next(err); }
};

exports.cancelSubscription = async (req, res, next) => {
    try {
        const sub = await Subscription.findOne({ _id: req.params.id, customer: req.user.id });
        if (!sub) return next(new ErrorResponse('Subscription not found', 404));
        sub.status = 'cancelled';
        await sub.save();
        res.status(200).json({ success: true, message: 'Subscription cancelled', data: sub });
    } catch (err) { next(err); }
};
