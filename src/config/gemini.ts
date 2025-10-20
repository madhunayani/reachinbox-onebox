import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    console.error('❌ ERROR: GEMINI_API_KEY is missing in .env file!');
    console.error('Please add: GEMINI_API_KEY=your-api-key-here');
    throw new Error('GEMINI_API_KEY is required in .env file');
}

export const genAI = new GoogleGenerativeAI(apiKey);
