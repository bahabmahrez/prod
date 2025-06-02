const express = require('express');
const {
    getReviewById,    // GET /api/reviews/:id
    updateReview,     // PUT /api/reviews/:id
    deleteReview,     // DELETE /api/reviews/:id
    // updateProductRating // This is a controller function, not typically a direct route
} = require('../controllers/review.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Routes for operating on a specific review by its ID
router.route('/:id')
    .get(protect, getReviewById)
    .put(protect, authorize('consumer', 'admin'), updateReview)
    .delete(protect, authorize('consumer', 'admin'), deleteReview);

module.exports = router;