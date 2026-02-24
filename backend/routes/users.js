const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, authorize('admin'), async (req, res) => {
    try {
        const users = await User.find({}).sort('-createdAt').select('-__v');
        res.json({ success: true, count: users.length, data: users });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/:id', protect, async (req, res) => {
    try {
        // Ownership check: only user themselves or admin can view
        if (req.user.id !== req.params.id && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Not authorized to view this profile' });
        }
        const user = await User.findById(req.params.id).select('-__v');
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        res.json({ success: true, data: user });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/:id', protect, async (req, res) => {
    try {
        // Ownership check: only user themselves or admin can update
        if (req.user.id !== req.params.id && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Not authorized to update this profile' });
        }
        const allowedFields = ['name', 'phone', 'address', 'preferences', 'pushToken'];
        const updates = {};
        allowedFields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
        if (req.user.role === 'admin' && req.body.isActive !== undefined) updates.isActive = req.body.isActive;
        const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).select('-__v');
        res.json({ success: true, data: user });
    } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});

router.delete('/:id', protect, authorize('admin'), async (req, res) => {
    try {
        await User.findByIdAndUpdate(req.params.id, { isActive: false });
        res.json({ success: true, message: 'User deactivated successfully' });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
