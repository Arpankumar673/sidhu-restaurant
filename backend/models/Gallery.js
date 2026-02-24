const mongoose = require('mongoose');

const GallerySchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: String,
    image: { type: String, required: true },
    category: {
        type: String,
        enum: ['food', 'ambience', 'events', 'team', 'awards'],
        default: 'food'
    },
    tags: [String],
    isFeatured: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Gallery', GallerySchema);
