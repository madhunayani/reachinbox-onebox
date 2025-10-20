import { QdrantClient } from '@qdrant/js-client-rest';
import { logger } from '../utils/logger';

export const qdrantClient = new QdrantClient({
    url: process.env.QDRANT_URL || 'http://localhost:6333'
});

export async function initializeQdrant(): Promise<void> {
    try {
        const collectionName = 'product_knowledge';

        const collections = await qdrantClient.getCollections();
        const exists = collections.collections.some((c: any) => c.name === collectionName);

        if (!exists) {
            await qdrantClient.createCollection(collectionName, {
                vectors: {
                    size: 768,
                    distance: 'Cosine'
                }
            });

            logger.info('Qdrant collection "product_knowledge" created');
        } else {
            logger.info('Qdrant collection "product_knowledge" already exists');
        }
    } catch (error) {
        logger.error('Error initializing Qdrant:', error);
        throw error;
    }
}
