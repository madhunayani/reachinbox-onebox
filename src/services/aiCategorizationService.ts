import { genAI } from '../config/gemini';
import { logger } from '../utils/logger';

type EmailCategory =
  | 'Interested'
  | 'Meeting Booked'
  | 'Not Interested'
  | 'Spam'
  | 'Out of Office'
  | 'Uncategorized';

const ALLOWED_CATEGORIES: EmailCategory[] = [
  'Interested',
  'Meeting Booked',
  'Not Interested',
  'Spam',
  'Out of Office',
];

export class AiCategorizationService {
  private model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash-exp',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          category: {
            type: 'STRING',
            enum: ALLOWED_CATEGORIES.slice(0, 5), // exclude 'Uncategorized'
          },
          confidence: {
            type: 'NUMBER',
            description: 'Confidence score between 0 and 1',
          },
          reasoning: {
            type: 'STRING',
            description: 'Brief explanation for the categorization',
          },
        },
        required: ['category'],
      },
    } as any,
    systemInstruction: `You are an expert email classifier for sales and business communications.
Your task is to categorize emails into exactly one of these five categories:

1. **Interested**: The sender shows genuine interest in the product/service, asks questions, wants more information, or expresses positive sentiment.
2. **Meeting Booked**: The email explicitly mentions scheduling, booking, or confirming a meeting or call.
3. **Not Interested**: Clear rejection, unsubscribe requests, or explicit lack of interest.
4. **Spam**: Promotional emails, newsletters, automated marketing, or irrelevant content.
5. **Out of Office**: Automatic out-of-office or vacation responders.

Analyze the email's subject and body carefully. Consider the sender's intent, tone, and explicit statements.
Return only the category name, a confidence score, and brief reasoning.`,
  });

  async categorizeEmail(
    subject: string,
    body: string,
    from: string
  ): Promise<{
    category: EmailCategory;
    confidence?: number;
    reasoning?: string;
  }> {
    try {
      const emailText = `
Subject: ${subject}
From: ${from}
Body: ${body.substring(0, 2000)}
      `.trim();

      const result = await this.model.generateContent(emailText);
      const response = result.response;
      const text = response.text();

      const parsed = JSON.parse(text);

      // --- CATEGORY NORMALIZATION LOGIC ---
      let rawCategory = (parsed.category || '').trim();
      // Find best match in ALLOWED_CATEGORIES (case & space insensitive)
      const category =
        ALLOWED_CATEGORIES.find(
          (c) => c.toLowerCase() === rawCategory.toLowerCase()
        ) || 'Uncategorized';

      logger.info(
        `Email categorized: ${category} (confidence: ${parsed.confidence || 'N/A'})`
      );

      return {
        category: category as EmailCategory,
        confidence: parsed.confidence,
        reasoning: parsed.reasoning,
      };
    } catch (error: any) {
      logger.error('Error categorizing email:', error.message);

      // Exponential backoff for rate limits
      if (
        error.message?.includes('429') ||
        error.message?.includes('quota')
      ) {
        logger.warn('Rate limit hit, implementing backoff');
        await this.sleep(5000);
        return this.categorizeEmail(subject, body, from);
      }

      return { category: 'Spam' };
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
