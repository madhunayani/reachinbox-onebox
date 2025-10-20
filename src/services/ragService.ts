import { genAI } from '../config/gemini';
import { qdrantClient } from '../config/qdrant';
import { logger } from '../utils/logger';

interface ProductKnowledge {
    id: string;
    text: string;
    category: string;
}

export class RagService {
    private readonly collectionName = 'product_knowledge';
    private embeddingModel = genAI.getGenerativeModel({ model: 'text-embedding-004' });
    private generativeModel = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

    async storeProductKnowledge(knowledge: ProductKnowledge[]): Promise<void> {
        try {
            logger.info('Storing product knowledge in Qdrant...');

            for (let i = 0; i < knowledge.length; i++) {
                const item = knowledge[i];
                
                const result = await this.embeddingModel.embedContent(item.text);
                const embedding = result.embedding.values;

                await qdrantClient.upsert(this.collectionName, {
                    points: [
                        {
                            id: i + 1,
                            vector: embedding,
                            payload: {
                                text: item.text,
                                category: item.category
                            }
                        }
                    ]
                });

                logger.info(`Stored knowledge item ${i + 1}/${knowledge.length}`);
            }

            logger.info('Product knowledge stored successfully');
        } catch (error) {
            logger.error('Error storing product knowledge:', error);
            throw error;
        }
    }

    async generateSuggestedReply(emailSubject: string, emailBody: string): Promise<string> {
        try {
            const queryText = `Subject: ${emailSubject}\n\n${emailBody}`;
            const queryResult = await this.embeddingModel.embedContent(queryText);
            const queryEmbedding = queryResult.embedding.values;

            const searchResults = await qdrantClient.search(this.collectionName, {
                vector: queryEmbedding,
                limit: 3
            });

            const context = searchResults
                .map((result: any) => result.payload.text)
                .join('\n\n');

            logger.info(`Retrieved ${searchResults.length} relevant context chunks`);

            const prompt = `You are a helpful sales assistant. Based ONLY on the context provided and the original email, draft a professional, concise, and relevant reply.

CONTEXT (Product/Company Information):
${context}

ORIGINAL EMAIL:
Subject: ${emailSubject}
Body: ${emailBody}

Draft a professional reply that:
1. Addresses the sender's questions or concerns
2. Uses information from the context when relevant
3. Is concise and actionable
4. Maintains a friendly, professional tone
5. Includes a clear call-to-action when appropriate

REPLY:`;

            const result = await this.generativeModel.generateContent(prompt);
            const suggestedReply = result.response.text();

            logger.info('Suggested reply generated successfully');

            return suggestedReply;
        } catch (error) {
            logger.error('Error generating suggested reply:', error);
            throw error;
        }
    }
}
