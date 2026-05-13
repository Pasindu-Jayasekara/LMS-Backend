const express = require('express');
const router = express.Router();
const { GoogleGenAI } = require('@google/genai');

// Initialize the Gemini API client
const ai = new GoogleGenAI({ 
    apiKey: process.env.GEMINI_API_KEY 
});

// POST /api/ai/ask
router.post('/ask', async (req, res) => {
    try {
        const { question } = req.body;

        if (!question) {
            return res.status(400).json({ error: 'Question is required' });
        }

        // System Prompt to guide AI behavior
        const systemPrompt = "You are a helpful, encouraging educational AI assistant for a university LMS. Answer the following student question clearly and concisely. Limit formatting to basic markdown. \n\nQuestion: ";

        // Generate content using Gemini 1.5 Flash (stable and fast)
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: systemPrompt + "\n\nStudent Question: " + question
        });

        // The SDK returns response.text as the generated answer
        res.json({ answer: response.text });

    } catch (error) {
        console.error('AI Assistant Error:', error);
        res.status(500).json({ 
            error: 'Failed to get a response from the AI assistant.',
            details: error.message 
        });
    }
});

module.exports = router;
