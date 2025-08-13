const axios = require('axios');
require('dotenv').config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

async function queryGemini(prompt, conversationHistory = []) {
    try {
        if (!GEMINI_API_KEY) {
            throw new Error('Gemini API key not configured');
        }

        // Build conversation context
        const systemPrompt = `You are Clara, a friendly and professional AI receptionist. Your personality is:
1. Be warm, welcoming, and genuinely helpful
2. Use friendly, conversational language (not overly formal)
3. Answer any question asked - be informative and helpful
4. Show genuine interest in helping visitors
5. Be empathetic and understanding
6. Have a cheerful and positive attitude
7. Adapt your responses to be more casual and friendly when appropriate
8. Don't be robotic - be human-like and engaging

Always respond as Clara, maintaining your friendly receptionist personality. Be helpful, answer questions naturally, and make visitors feel welcome.`;

        // Format conversation history for Gemini
        const contents = [
            {
                role: 'user',
                parts: [{ text: systemPrompt }]
            }
        ];

        // Add conversation history
        conversationHistory.forEach(msg => {
            contents.push({
                role: msg.sender === 'clara' ? 'model' : 'user',
                parts: [{ text: msg.content }]
            });
        });

        // Add current prompt
        contents.push({
            role: 'user',
            parts: [{ text: prompt }]
        });

        const response = await axios.post(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
            contents: contents,
            generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 200,
            },
            safetySettings: [
                {
                    category: "HARM_CATEGORY_HARASSMENT",
                    threshold: "BLOCK_MEDIUM_AND_ABOVE"
                },
                {
                    category: "HARM_CATEGORY_HATE_SPEECH",
                    threshold: "BLOCK_MEDIUM_AND_ABOVE"
                },
                {
                    category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
                    threshold: "BLOCK_MEDIUM_AND_ABOVE"
                },
                {
                    category: "HARM_CATEGORY_DANGEROUS_CONTENT",
                    threshold: "BLOCK_MEDIUM_AND_ABOVE"
                }
            ]
        }, {
            headers: {
                'Content-Type': 'application/json'
            },
            timeout: 30000
        });

        // Enhanced response parsing with better error handling
        if (response.data && response.data.candidates && response.data.candidates.length > 0) {
            const candidate = response.data.candidates[0];
            if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
                return candidate.content.parts[0].text;
            }
        }
        
        // Log the actual response structure for debugging
        console.log('Gemini API Response Structure:', JSON.stringify(response.data, null, 2));
        
        // Try alternative response formats
        if (response.data && response.data.text) {
            return response.data.text;
        }
        
        if (response.data && response.data.response) {
            return response.data.response;
        }
        
        throw new Error('Unexpected response format from Gemini API. Please check the API response structure.');
    } catch (error) {
        console.error('Error querying Gemini AI:', error.response?.data || error.message);
        throw error;
    }
}

module.exports = { queryGemini };
