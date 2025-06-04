
const express = require('express');
const { interactWithChatbot } = require('../controllers/chatbot.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();


router.post('/interact', protect, interactWithChatbot);

module.exports = router;