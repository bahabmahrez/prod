// routes/user.routes.js
const express = require('express');
const {
    updateMyProfile,
    getMyReviews,
} = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

// All routes in this file are for the currently authenticated user, so protect all.
router.use(protect); // Apply protect middleware to all routes in this file

router.route('/me')
    .put(updateMyProfile); // PUT /api/users/me

router.route('/me/reviews')
    .get(getMyReviews); // GET /api/users/me/reviews

module.exports = router;