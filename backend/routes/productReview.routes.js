const express = require('express');
const {
    createReview,
    getProductReviews,
} = require('../controllers/review.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router({ mergeParams: true }); // mergeParams is key here

router.route('/')
    .post(protect, authorize('consumer'), createReview)
    .get(protect, getProductReviews); // You made this protected, was 'public' in controller comment

module.exports = router;