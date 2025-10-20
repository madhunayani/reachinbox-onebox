import { Client } from '@elastic/elasticsearch';
import { logger } from '../utils/logger';

export const elasticsearchClient = new Client({
    node: process.env.ELASTICSEARCH_NODE || 'http://localhost:9200'
});

export async function initializeElasticsearch(): Promise<void> {
    try {
        // Check connection
        const health = await elasticsearchClient.cluster.health({});
        logger.info('Elasticsearch connected:', health);

        // Create index with proper mapping
        const indexExists = await elasticsearchClient.indices.exists({
            index: 'emails'
        });

        if (!indexExists.body && !indexExists) {
            await elasticsearchClient.indices.create({
                index: 'emails',
                body: {
                    mappings: {
                        properties: {
                            id: { type: 'keyword' },
                            accountId: { type: 'keyword' },
                            folder: { type: 'keyword' },
                            subject: { 
                                type: 'text',
                                fields: {
                                    keyword: { type: 'keyword' }
                                }
                            },
                            body: { type: 'text' },
                            from: { 
                                type: 'text',
                                fields: {
                                    keyword: { type: 'keyword' }
                                }
                            },
                            to: { type: 'keyword' },
                            cc: { type: 'keyword' },
                            date: { type: 'date' },
                            aiCategory: { type: 'keyword' },
                            hasAttachments: { type: 'boolean' },
                            indexedAt: { type: 'date' }
                        }
                    }
                }
            } as any); // Type assertion to bypass strict typing

            logger.info('Elasticsearch index "emails" created');
        } else {
            logger.info('Elasticsearch index "emails" already exists');
        }
    } catch (error) {
        logger.error('Error initializing Elasticsearch:', error);
        throw error;
    }
}
