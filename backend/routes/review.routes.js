// routes/review.routes.js
const express = require('express');
const {
    createReview,       // Will be POST /api/products/:productId/reviews
    getProductReviews,  // Will be GET  /api/products/:productId/reviews
    getReviewById,
    updateReview,
    deleteReview,
    updateProductRating
} = require('../controllers/review.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// 'mergeParams: true' is important here to access :productId from the parent router (product.routes.js)
const router = express.Router({ mergeParams: true });

router.route('/')
    .post(protect, authorize('consumer'), createReview) // Only consumers can create
    .get(protect ,getProductReviews); // Anyone can get reviews for a product

router.route('/:id') // Here :id refers to the review's ID
    .get(protect,getReviewById) // Get a specific review
    .put(protect, authorize('consumer', 'admin'), updateReview)
    .delete(protect, authorize('consumer', 'admin'), deleteReview); // Owner consumer or admin can delete
    
module.exports = router;