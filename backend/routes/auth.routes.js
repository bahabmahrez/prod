// routes/auth.routes.js
const express = require('express');
const {
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    requestPasswordReset, // <--- IMPORT
    resetPassword,        // <--- IMPORT
} = require('../controllers/auth.controller');
const { uploadSingleDocument } = require('../middleware/upload.middleware');
const { protect } = require('../middleware/auth.middleware'); // We'll create this next

const router = express.Router();

router.post('/register',uploadSingleDocument, registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser); // Though a GET could also work, POST is common for state changes
router.get('/me', protect, getMe); // protect middleware will run before getMe
router.post('/request-password-reset', requestPasswordReset);
router.post('/reset-password/:token', resetPassword);

module.exports = router;