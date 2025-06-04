const express = require('express');
const {
    getReviewById,
    updateReview,
    deleteReview,

} = require('../controllers/review.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();


router.route('/:id')
    .get(protect, getReviewById)
    .put(protect, authorize('consumer', 'admin'), updateReview)
    .delete(protect, authorize('consumer', 'admin'), deleteReview);

module.exports = router;