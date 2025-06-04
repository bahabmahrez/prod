
const express = require('express');
const {
    updateMyProfile,
    getMyReviews,
} = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();


router.use(protect);

router.route('/me')
    .put(updateMyProfile);

router.route('/me/reviews')
    .get(getMyReviews);

module.exports = router;