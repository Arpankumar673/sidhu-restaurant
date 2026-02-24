const mongoose = require('mongoose');

const MenuItemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Dish name is required'],
        trim: true,
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    description: {
        type: String,
        required: [true, 'Description is required'],
        maxlength: [500, 'Description cannot exceed 500 characters']
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative']
    },
    discountPrice: { type: Number, default: 0 },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: [
            'Starters', 'Breads', 'Dal & Curries', 'Rice & Biryani',
            'Tandoor', 'Paneer Specials', 'Non-Veg Specials', 'Thali',
            'Desserts', 'Beverages', 'Tiffin Specials'
        ]
    },
    image: { type: String, default: 'default-food.jpg' },
    images: [String],
    isVeg: { type: Boolean, default: true },
    isJain: { type: Boolean, default: false },
    spiceLevel: {
        type: String,
        enum: ['Mild', 'Medium', 'Hot', 'Extra Hot'],
        default: 'Medium'
    },
    servingSize: { type: String, default: '1 person' },
    preparationTime: { type: Number, default: 20 }, // minutes
    calories: { type: Number },
    allergens: [String],
    ingredients: [String],
    tags: [String],
    isAvailable: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isPopular: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isNewItem: { type: Boolean, default: false },
    rating: {
        average: { type: Number, default: 0, min: 0, max: 5 },
        count: { type: Number, default: 0 }
    },
    totalOrders: { type: Number, default: 0 },
    customizations: [{
        name: String,
        options: [{
            label: String,
            price: { type: Number, default: 0 }
        }],
        required: { type: Boolean, default: false }
    }],
    sortOrder: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

MenuItemSchema.index({ category: 1, isAvailable: 1, price: 1 });
MenuItemSchema.index({ isFeatured: 1, isAvailable: 1 });
MenuItemSchema.index({ name: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('MenuItem', MenuItemSchema);
