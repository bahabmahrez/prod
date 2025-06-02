// models/Category.model.js
const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Category name is required'],
            unique: true, // Category names should be unique
            trim: true,
        },
        description: {
            type: String,
            trim: true,
        },
        // You could add a field for an icon or image URL if needed
        // iconUrl: {
        //     type: String,
        //     trim: true,
        // },
        isActive: { // For category visibility, soft delete
            type: Boolean,
            default: true,
        }
    },
    {
        timestamps: true,
    }
);

// Optional: If you want to allow hierarchical categories (sub-categories)
// categorySchema.add({
//     parentCategory: {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: 'Category',
//         default: null
//     }
// });

const Category = mongoose.model('Category', categorySchema);

module.exports = Category;