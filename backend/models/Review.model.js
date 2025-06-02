// models/Review.model.js
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'Product', // Reference to the Product model
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User', // Reference to the User model (the consumer who wrote the review)
        },
        rating: {
            type: Number,
            required: [true, 'Please provide a rating'],
            min: 1,
            max: 5,
        },
        comment: {
            type: String,
            trim: true,
            // required: [true, 'Please provide a comment for your review'], // Make optional if desired
        },
        // If you want to implement review moderation or reporting
        // status: {
        //     type: String,
        //     enum: ['pending', 'approved', 'rejected', 'reported'],
        //     default: 'pending' // Or 'approved' if reviews are live immediately
        // },
        // isHelpfulCount: {
        //     type: Number,
        //     default: 0
        // }
    },
    {
        timestamps: true, // Adds createdAt and updatedAt
    }
);

// Optional: Prevent a user from reviewing the same product multiple times
// reviewSchema.index({ product: 1, user: 1 }, { unique: true });

// Optional: Static method to calculate average rating for a product
// This would typically be called after a review is saved or deleted.
// It's more complex to implement correctly (e.g., needs to be triggered on save, update, delete)
// and might be better handled at the application/controller layer or with database triggers/aggregation pipelines.
/*
reviewSchema.statics.calculateAverageRating = async function(productId) {
    const obj = await this.aggregate([
        {
            $match: { product: productId }
        },
        {
            $group: {
                _id: '$product',
                averageRating: { $avg: '$rating' },
                numberOfReviews: { $sum: 1 }
            }
        }
    ]);

    try {
        if (obj.length > 0) {
            await mongoose.model('Product').findByIdAndUpdate(productId, {
                averageRating: obj[0].averageRating,
                numberOfReviews: obj[0].numberOfReviews
            });
        } else {
            // If no reviews, reset to defaults
            await mongoose.model('Product').findByIdAndUpdate(productId, {
                averageRating: 0,
                numberOfReviews: 0
            });
        }
    } catch (err) {
        console.error(err);
    }
};

reviewSchema.post('save', function() {
    // 'this.constructor' refers to the model (Review)
    this.constructor.calculateAverageRating(this.product);
});

// Also need to handle for findByIdAndUpdate, findByIdAndDelete if a review is changed or removed
// This can get tricky quickly.
*/

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;