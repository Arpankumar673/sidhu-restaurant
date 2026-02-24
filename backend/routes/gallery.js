const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Gallery = require('../models/Gallery');

router.get('/', async (req, res) => {
    try {
        const query = { isActive: true };
        if (req.query.category) query.category = req.query.category;
        const items = await Gallery.find(query).sort('sortOrder -createdAt');
        res.json({ success: true, count: items.length, data: items });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/', protect, authorize('admin'), async (req, res) => {
    try {
        const item = await Gallery.create({ ...req.body, uploadedBy: req.user.id });
        res.status(201).json({ success: true, data: item });
    } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});

router.put('/:id', protect, authorize('admin'), async (req, res) => {
    try {
        const item = await Gallery.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json({ success: true, data: item });
    } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});

router.delete('/:id', protect, authorize('admin'), async (req, res) => {
    try {
        await Gallery.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Gallery item deleted' });
    } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});

module.exports = router;
