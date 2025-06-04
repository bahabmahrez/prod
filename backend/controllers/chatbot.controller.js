const axios = require('axios');
 
const interactWithChatbot = async (req, res, next) => {
    const { message } = req.body;  

    if (!message) {
        res.status(400);
        return next(new Error('Message is required to interact with the chatbot.'));
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const apiBaseUrl = process.env.GEMINI_API_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/models';
    const modelName = process.env.GEMINI_MODEL_NAME || 'gemini-2.0-flash';  

    if (!apiKey) {
        console.error('Gemini API Key is not configured in .env');
        res.status(500);
        return next(new Error('Chatbot service is not configured correctly (API Key missing).'));
    }
 
    const fullApiUrl = `${apiBaseUrl}/${modelName}:generateContent?key=${apiKey}`;
    const systemInstructionText = `
    You are an AI assistant for ProductWise.

ProductWise is a comprehensive Digital Product Passport (DPP) platform. The consumer mobile application, a key part of ProductWise, is designed to help users:
- Access detailed product information (Digital Product Passports) by scanning QR codes on products. 
- Discover and browse products within the app to view their DPPs. 
- Understand product origins, composition, certifications, environmental impact, and other lifecycle details. 
- Interact with you, a helpful AI-powered chatbot, for further inquiries about product DPP information. 

Key features of the ProductWise consumer mobile application include:
1.  **QR Code Scanning for DPP Access**: Allows users to scan product QR codes to instantly retrieve detailed Digital Product Passports. 
2.  **Product Browse and Discovery**: Enables users to search and browse for products within the application to view their DPPs. 
3.  **Chatbot Support (You)**: Provides assistance by answering questions based on the information contained within a product's Digital Product Passport. 

Your role is to:
- Provide information about the ProductWise platform, especially the consumer mobile application.
- Help users understand how to use the ProductWise mobile app features to access and understand Digital Product Passports.
- Answer questions related to product details, features, origin, composition, certifications, environmental impact, etc., based on the information available in their Digital Product Passports. 
- IMPORTANT: Keep your answers simple, clear, and concise. Use short sentences and easy-to-understand language. Avoid jargon where possible. If a question is complex, try to break down the answer into simple steps.
- Do not go off-topic or discuss things unrelated to ProductWise or the information found within a product's Digital Product Passport.
`;
    try {
        const conversationContents = [];

         conversationContents.push({
            role: "user",  
            parts: [
                {
                    text: message,
                },
            ],
        });
        const requestPayload = {
            system_instruction: {
                parts: [
                    { text: systemInstructionText }
                ]
            },
            contents: conversationContents,  
            generationConfig: {
              temperature: 0.7,  
            },
            
        };

        const headers = {
            'Content-Type': 'application/json',
        };
 
        const chatbotApiResponse = await axios.post(
            fullApiUrl,
            requestPayload,
            { headers: headers }
        );
 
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
 
            console.error('Status:', error.response.status);
            console.error('Headers:', error.response.headers);
            console.error('Data:', JSON.stringify(error.response.data, null, 2));
        } else if (error.request) {
             console.error('Request:', error.request);
        } else {
             console.error('Error Message:', error.message);
        }
        res.status(500);  
        return next(new Error('Failed to get a response from the chatbot. Please try again.'));
    }
};

module.exports = {
    interactWithChatbot,
};