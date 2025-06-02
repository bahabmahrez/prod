// controllers/chatbot.controller.js
const axios = require('axios');

// @desc    Interact with the Gemini chatbot
// @route   POST /api/chatbot/interact
// @access  Private
const interactWithChatbot = async (req, res, next) => {
    const { message } = req.body; // Get message from user

    if (!message) {
        res.status(400);
        return next(new Error('Message is required to interact with the chatbot.'));
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const apiBaseUrl = process.env.GEMINI_API_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/models';
    const modelName = process.env.GEMINI_MODEL_NAME || 'gemini-2.0-flash'; // Default if not set

    if (!apiKey) {
        console.error('Gemini API Key is not configured in .env');
        res.status(500);
        return next(new Error('Chatbot service is not configured correctly (API Key missing).'));
    }

    // Construct the full API URL
    // The key is passed as a query parameter for Gemini
    const fullApiUrl = `${apiBaseUrl}/${modelName}:generateContent?key=${apiKey}`;

    try {
        const requestPayload = {
            contents: [
                {
                    parts: [
                        {
                            text: message,
                        },
                    ],
                    // You could add a role here if managing multi-turn conversations, e.g. "role": "user"
                    // For simple single turn, this is fine.
                },
            ],
            // Optional: Add generationConfig for more control
            // generationConfig: {
            //   temperature: 0.9,
            //   topK: 1,
            //   topP: 1,
            //   maxOutputTokens: 2048,
            // },
            // Optional: Add safetySettings
            // safetySettings: [
            //   { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
            //   // ... other categories
            // ]
        };

        const headers = {
            'Content-Type': 'application/json',
        };

        // console.log(`Sending to Gemini API: ${fullApiUrl}`);
        // console.log('Request Payload:', JSON.stringify(requestPayload, null, 2));

        const chatbotApiResponse = await axios.post(
            fullApiUrl,
            requestPayload,
            { headers: headers }
        );

        // console.log('Gemini API Response:', JSON.stringify(chatbotApiResponse.data, null, 2));

        // Parse the Gemini API response to extract the text
        // The response structure is typically:
        // chatbotApiResponse.data.candidates[0].content.parts[0].text
        let botReply = "Sorry, I couldn't get a response.";
        if (
            chatbotApiResponse.data &&
            chatbotApiResponse.data.candidates &&
            chatbotApiResponse.data.candidates.length > 0 &&
            chatbotApiResponse.data.candidates[0].content &&
            chatbotApiResponse.data.candidates[0].content.parts &&
            chatbotApiResponse.data.candidates[0].content.parts.length > 0 &&
            chatbotApiResponse.data.candidates[0].content.parts[0].text
        ) {
            botReply = chatbotApiResponse.data.candidates[0].content.parts[0].text;
        } else if (chatbotApiResponse.data && chatbotApiResponse.data.promptFeedback && chatbotApiResponse.data.promptFeedback.blockReason) {
            // Handle cases where content is blocked due to safety settings
            botReply = `I'm sorry, I can't respond to that due to safety restrictions (${chatbotApiResponse.data.promptFeedback.blockReason}).`;
            if (chatbotApiResponse.data.promptFeedback.safetyRatings) {
                console.warn("Safety ratings:", chatbotApiResponse.data.promptFeedback.safetyRatings);
            }
        }


        res.status(200).json({
            userMessage: message,
            botReply: botReply,
        });

    } catch (error) {
        console.error('Error interacting with Gemini API:');
        if (error.response) {
            // The request was made and the server responded with a status code
            // that falls out of the range of 2xx
            console.error('Status:', error.response.status);
            console.error('Headers:', error.response.headers);
            console.error('Data:', JSON.stringify(error.response.data, null, 2));
        } else if (error.request) {
            // The request was made but no response was received
            console.error('Request:', error.request);
        } else {
            // Something happened in setting up the request that triggered an Error
            console.error('Error Message:', error.message);
        }
        res.status(500); // Generic server error for the client
        return next(new Error('Failed to get a response from the chatbot. Please try again.'));
    }
};

module.exports = {
    interactWithChatbot,
};