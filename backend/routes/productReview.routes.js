const express = require('express');
const {
    createReview,
    getProductReviews,
} = require('../controllers/review.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router({ mergeParams: true });

router.route('/')
    .post(protect, authorize('consumer'), createReview)
    .get(protect, getProductReviews);

module.exports = router;