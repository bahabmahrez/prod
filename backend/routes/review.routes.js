
const express = require('express');
const {
    createReview,
    getProductReviews,
    getReviewById,
    updateReview,
    deleteReview,
    updateProductRating
} = require('../controllers/review.controller');
const { protect, authorize } = require('../middleware/auth.middleware');


const router = express.Router({ mergeParams: true });

router.route('/')
    .post(protect, authorize('consumer'), createReview)
    .get(protect ,getProductReviews);

router.route('/:id')
    .get(protect,getReviewById)
    .put(protect, authorize('consumer', 'admin'), updateReview)
    .delete(protect, authorize('consumer', 'admin'), deleteReview);

module.exports = router;