import { elasticsearchClient } from '../config/elasticsearch';
import { EmailDocument } from '../models/EmailDocument';
import { logger } from '../utils/logger';

export class ElasticsearchService {
    private readonly indexName = 'emails';

    async indexEmail(email: EmailDocument): Promise<void> {
        try {
            await elasticsearchClient.index({
                index: this.indexName,
                id: `${email.accountId}-${email.id}`,
                body: email  // ✅ ES v7 uses 'body', not 'document'
            });

            logger.info(`Email indexed: ${email.subject} (${email.id})`);
        } catch (error) {
            logger.error('Error indexing email:', error);
            throw error;
        }
    }

    async updateEmailCategory(emailId: string, accountId: string, category: string): Promise<void> {
        try {
            await elasticsearchClient.update({
                index: this.indexName,
                id: `${accountId}-${emailId}`,
                body: {  // ✅ ES v7 uses 'body'
                    doc: {
                        aiCategory: category
                    }
                }
            });

            logger.info(`Email category updated: ${emailId} -> ${category}`);
        } catch (error) {
            logger.error('Error updating email category:', error);
            throw error;
        }
    }

    async searchEmails(params: {
        query?: string;
        accountId?: string;
        folder?: string;
        category?: string;
        from?: number;
        size?: number;
    }): Promise<{ emails: EmailDocument[]; total: number }> {
        try {
            const mustClauses: any[] = [];
            const filterClauses: any[] = [];

            if (params.query) {
                mustClauses.push({
                    multi_match: {
                        query: params.query,
                        fields: ['subject^2', 'body', 'from']
                    }
                });
            }

            if (params.accountId) {
                filterClauses.push({ term: { accountId: params.accountId } });
            }
            if (params.folder) {
                filterClauses.push({ term: { folder: params.folder } });
            }
            if (params.category) {
                filterClauses.push({ term: { aiCategory: params.category } });
            }

            const response = await elasticsearchClient.search({
                index: this.indexName,
                from: params.from || 0,
                size: params.size || 20,
                body: {  // ✅ ES v7 wraps everything in 'body'
                    query: {
                        bool: {
                            must: mustClauses.length > 0 ? mustClauses : [{ match_all: {} }],
                            filter: filterClauses
                        }
                    },
                    sort: [{ date: { order: 'desc' } }]
                }
            });

            const emails = response.body.hits.hits.map((hit: any) => hit._source as EmailDocument);
            const total = typeof response.body.hits.total === 'number' 
                ? response.body.hits.total 
                : response.body.hits.total?.value || 0;

            return { emails, total };
        } catch (error) {
            logger.error('Error searching emails:', error);
            throw error;
        }
    }

    async getEmailById(emailId: string, accountId: string): Promise<EmailDocument | null> {
        try {
            const response = await elasticsearchClient.get({
                index: this.indexName,
                id: `${accountId}-${emailId}`
            });

            return response.body._source as EmailDocument;
        } catch (error: any) {
            if (error.meta?.statusCode === 404) {
                return null;
            }
            logger.error('Error getting email by ID:', error);
            throw error;
        }
    }
}
