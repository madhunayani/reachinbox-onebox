import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { ImapService } from './services/imapService';
import { ElasticsearchService } from './services/elasticsearchService';
import { AiCategorizationService } from './services/aiCategorizationService';
import { WebhookService } from './services/webhookService';
import { RagService } from './services/ragService';
import { initializeElasticsearch } from './config/elasticsearch';
import { initializeQdrant } from './config/qdrant';
import { logger } from './utils/logger';
import emailRoutes from './routes/emailRoutes';
import { productKnowledge } from './data/productKnowledge';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Services
const esService = new ElasticsearchService();
const aiService = new AiCategorizationService();
const webhookService = new WebhookService();
const ragService = new RagService();

// Routes
app.use('/api', emailRoutes);

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        services: {
            elasticsearch: 'running',
            qdrant: 'running',
            imap: 'connected'
        }
    });
});

// ✨ NEW: Test webhook routes
app.post('/test-webhook', async (req, res) => {
    try {
        logger.info('Test webhook endpoint called');
        
        const testEmail = {
            id: 'test-' + Date.now(),
            accountId: 'test@example.com',
            folder: 'INBOX',
            subject: 'Test Email - Webhook Check',
            body: 'This is a test email to verify webhook functionality.',
            from: 'test@example.com',
            to: ['madhunayani12@gmail.com'],
            cc: [],
            date: new Date(),
            aiCategory: 'Interested' as any,
            hasAttachments: false,
            indexedAt: new Date()
        };

        // Test generic webhook
        await webhookService.notifyInterestedLead(testEmail);
        
        res.json({
            success: true,
            message: 'Test webhook sent! Check webhook.site',
            data: testEmail
        });
    } catch (error: any) {
        logger.error('Test webhook error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.post('/test-slack', async (req, res) => {
    try {
        logger.info('Test Slack webhook endpoint called');
        
        const testEmail = {
            id: 'slack-test-' + Date.now(),
            accountId: 'test@example.com',
            folder: 'INBOX',
            subject: 'Test Slack Notification',
            body: 'This is a test to verify Slack webhook integration is working correctly.',
            from: 'demo@test.com',
            to: ['madhunayani12@gmail.com'],
            cc: [],
            date: new Date(),
            aiCategory: 'Interested' as any,
            hasAttachments: false,
            indexedAt: new Date()
        };

        // Test Slack webhook
        await webhookService.notifyInterestedLead(testEmail);
        
        res.json({
            success: true,
            message: 'Test Slack notification sent! Check your Slack channel',
            data: testEmail
        });
    } catch (error: any) {
        logger.error('Test Slack webhook error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});


// Root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Initialize everything
async function initialize() {
    try {
        logger.info('Starting ReachInbox AI Email Onebox...');

        // 1. Initialize Elasticsearch
        logger.info('Initializing Elasticsearch...');
        await initializeElasticsearch();

        // 2. Initialize Qdrant
        logger.info('Initializing Qdrant...');
        await initializeQdrant();

        // 3. Store product knowledge (only on first run)
        logger.info('Storing product knowledge...');
        try {
            await ragService.storeProductKnowledge(productKnowledge);
        } catch (error) {
            logger.warn('Product knowledge already stored or error:', error);
        }

        // 4. Setup IMAP for Account 1
        if (process.env.EMAIL_ACCOUNT_1 && process.env.EMAIL_PASSWORD_1 && process.env.EMAIL_HOST_1) {
            logger.info(`Setting up IMAP for ${process.env.EMAIL_ACCOUNT_1}...`);
            
            const imapService1 = new ImapService({
                user: process.env.EMAIL_ACCOUNT_1!,
                password: process.env.EMAIL_PASSWORD_1!,
                host: process.env.EMAIL_HOST_1!
            });

            imapService1.on('newEmail', async (email) => {
                logger.info(`📧 New email received: ${email.subject}`);

                try {
                    // 1. Index in Elasticsearch
                    await esService.indexEmail(email);

                    // 2. Categorize with AI
                    const { category } = await aiService.categorizeEmail(
                        email.subject,
                        email.body,
                        email.from
                    );

                    // 3. Update category in Elasticsearch
                    await esService.updateEmailCategory(email.id, email.accountId, category);

                    // 4. Trigger webhooks if interested
                    email.aiCategory = category as any;
                    await webhookService.notifyInterestedLead(email);

                    logger.info(`✅ Email processed successfully: ${email.subject} [${category}]`);
                } catch (error) {
                    logger.error('Error processing email:', error);
                }
            });

            imapService1.connect();
        } else {
            logger.warn('EMAIL_ACCOUNT_1 not configured. Skipping...');
        }

        // 5. Add Account 2 if configured
        if (process.env.EMAIL_ACCOUNT_2 && process.env.EMAIL_PASSWORD_2 && process.env.EMAIL_HOST_2) {
            logger.info(`Setting up IMAP for ${process.env.EMAIL_ACCOUNT_2}...`);
            
            const imapService2 = new ImapService({
                user: process.env.EMAIL_ACCOUNT_2!,
                password: process.env.EMAIL_PASSWORD_2!,
                host: process.env.EMAIL_HOST_2!
            });

            imapService2.on('newEmail', async (email) => {
                try {
                    await esService.indexEmail(email);
                    const { category } = await aiService.categorizeEmail(
                        email.subject,
                        email.body,
                        email.from
                    );
                    await esService.updateEmailCategory(email.id, email.accountId, category);
                    email.aiCategory = category as any;
                    await webhookService.notifyInterestedLead(email);
                } catch (error) {
                    logger.error('Error processing email (Account 2):', error);
                }
            });

            imapService2.connect();
        }

        logger.info('✅ All services initialized successfully!');
    } catch (error) {
        logger.error('❌ Initialization error:', error);
        process.exit(1);
    }
}

// Start server
app.listen(PORT, async () => {
    logger.info(`🚀 Server running on http://localhost:${PORT}`);
    logger.info(`📊 Frontend: http://localhost:${PORT}`);
    logger.info(`🔍 API: http://localhost:${PORT}/api/emails`);
    await initialize();
});

// Graceful shutdown
process.on('SIGINT', () => {
    logger.info('Shutting down gracefully...');
    process.exit(0);
});
