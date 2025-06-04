
const express = require('express');
const {
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    requestPasswordReset,
    resetPassword,
} = require('../controllers/auth.controller');
const { uploadSingleDocument } = require('../middleware/upload.middleware');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/register',uploadSingleDocument, registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.get('/me', protect, getMe);
router.post('/request-password-reset', requestPasswordReset);
router.post('/reset-password/:token', resetPassword);

module.exports = router;