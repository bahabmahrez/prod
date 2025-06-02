// routes/chatbot.routes.js
const express = require('express');
const { interactWithChatbot } = require('../controllers/chatbot.controller');
const { protect } = require('../middleware/auth.middleware'); // Assuming only logged-in users can chat

const router = express.Router();

// All chatbot interactions will likely be POST requests
router.post('/interact', protect, interactWithChatbot);

module.exports = router;