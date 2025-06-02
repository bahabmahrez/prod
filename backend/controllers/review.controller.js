// controllers/review.controller.js
const Review = require('../models/Review.model');
const Product = require('../models/Product.model');
// const User = require('../models/User.model'); // Not strictly needed here unless populating user details beyond _id

// @desc    Create a new review for a product
// @route   POST /api/products/:productId/reviews
// @access  Private/Consumer (logged-in consumer can review)
const createReview = async (req, res, next) => {
    const { rating, comment } = req.body;
    const productId = req.params.productId;
    const userId = req.user._id; // Logged-in user (consumer)

    if (!rating) {
        res.status(400);
        return next(new Error('Rating is required.'));
    }
    if (req.user.role !== 'consumer') {
        res.status(403);
        return next(new Error('Only consumers can submit reviews.'));
    }

    try {
        const product = await Product.findById(productId);
        if (!product || !product.isActive) {
            res.status(404);
            return next(new Error('Product not found or is inactive. Cannot review.'));
        }

        // Check if the user has already reviewed this product
        const existingReview = await Review.findOne({ product: productId, user: userId });
        if (existingReview) {
            res.status(400);
            return next(new Error('You have already reviewed this product.'));
        }

        const review = await Review.create({
            product: productId,
            user: userId,
            rating: Number(rating),
            comment,
        });

        // OPTIONAL: Update average rating on the product
        // This is a good place to trigger an update of the product's averageRating and numberOfReviews
        // For simplicity in the 3-day sprint, we might skip direct update and calculate on-the-fly when fetching product.
        // If implementing:
        // await updateProductRating(productId);

        res.status(201).json(review);
    } catch (error) {
        next(error);
    }
};

// @desc    Get all reviews for a specific product
// @route   GET /api/products/:productId/reviews
// @access  Public
const getProductReviews = async (req, res, next) => {
    const productId = req.params.productId;
    const pageSize = parseInt(req.query.pageSize) || 5;
    const page = parseInt(req.query.page) || 1;

    try {
        const product = await Product.findById(productId);
        if (!product) { // Could also check isActive if reviews for inactive products shouldn't be shown
            res.status(404);
            return next(new Error('Product not found.'));
        }

        const count = await Review.countDocuments({ product: productId });
        const reviews = await Review.find({ product: productId })
            .populate('user', 'username firstName lastName') // Show username/name of the reviewer
            .sort({ createdAt: -1 }) // Newest reviews first
            .limit(pageSize)
            .skip(pageSize * (page - 1));

        res.status(200).json({
            reviews,
            page,
            pages: Math.ceil(count / pageSize),
            count,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get a single review by ID (less common, but for completeness)
// @route   GET /api/reviews/:id
// @access  Public (or Private/Admin)
const getReviewById = async (req, res, next) => {
    try {
        const review = await Review.findById(req.params.id).populate('user', 'username').populate('product', 'name');
        if (!review) {
            res.status(404);
            return next(new Error('Review not found'));
        }
        res.status(200).json(review);
    } catch (error) {
        next(error);
    }
};


// @desc    Update a review (only by the user who wrote it, or admin)
// @route   PUT /api/reviews/:id
// @access  Private (Owner or Admin)
const updateReview = async (req, res, next) => {
    const { rating, comment } = req.body;
    const reviewId = req.params.id;
    const userId = req.user._id;

    try {
        const review = await Review.findById(reviewId);
        if (!review) {
            res.status(404);
            return next(new Error('Review not found'));
        }

        // Authorization: Check if logged-in user is the owner or an admin
        const isOwner = review.user.equals(userId);
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isAdmin) {
            res.status(403);
            return next(new Error('Not authorized to update this review.'));
        }

        if (rating) review.rating = Number(rating);
        if (comment !== undefined) review.comment = comment; // Allow empty comment to clear it

        const updatedReview = await review.save();

        // OPTIONAL: Recalculate product's average rating
        // await updateProductRating(review.product);

        res.status(200).json(updatedReview);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a review (only by the user who wrote it, or admin)
// @route   DELETE /api/reviews/:id
// @access  Private (Owner or Admin)
const deleteReview = async (req, res, next) => {
    const reviewId = req.params.id;
    const userId = req.user._id;

    try {
        const review = await Review.findById(reviewId);
        if (!review) {
            res.status(404);
            return next(new Error('Review not found'));
        }

        const isOwner = review.user.equals(userId);
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isAdmin) {
            res.status(403);
            return next(new Error('Not authorized to delete this review.'));
        }

        const productId = review.product; // Store product ID before deleting review
        await review.deleteOne(); // Mongoose v5+ (or review.remove() for older)

        // OPTIONAL: Recalculate product's average rating
        // await updateProductRating(productId);

        res.status(200).json({ message: 'Review removed successfully' });
    } catch (error) {
        next(error);
    }
};


// Helper function to update product's average rating (if you choose to implement it)
const updateProductRating = async (productId) => {
    try {
        const stats = await Review.aggregate([
            { $match: { product: new mongoose.Types.ObjectId(productId) } },
            {
                $group: {
                    _id: '$product',
                    numReviews: { $sum: 1 },
                    avgRating: { $avg: '$rating' }
                }
            }
        ]);

        if (stats.length > 0) {
            await Product.findByIdAndUpdate(productId, {
                averageRating: stats[0].avgRating.toFixed(1), // Round to one decimal place
                numberOfReviews: stats[0].numReviews
            });
        } else {
            // No reviews, reset
            await Product.findByIdAndUpdate(productId, {
                averageRating: 0,
                numberOfReviews: 0
            });
        }
    } catch (error) {
        console.error('Error updating product rating:', error);
        // Decide if this error should propagate or just be logged
    }
};


module.exports = {
    createReview,
    getProductReviews,
    getReviewById,
    updateReview,
    updateProductRating,
    deleteReview,
};