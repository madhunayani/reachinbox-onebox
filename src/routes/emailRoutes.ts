import express from 'express';
import { ElasticsearchService } from '../services/elasticsearchService';
import { RagService } from '../services/ragService';

const router = express.Router();
const esService = new ElasticsearchService();
const ragService = new RagService();

// Get all emails with pagination
router.get('/emails', async (req, res) => {
    try {
        const { 
            q, 
            account, 
            folder, 
            category, 
            page = '1', 
            limit = '20' 
        } = req.query;

        const from = (parseInt(page as string) - 1) * parseInt(limit as string);

        const result = await esService.searchEmails({
            query: q as string,
            accountId: account as string,
            folder: folder as string,
            category: category as string,
            from,
            size: parseInt(limit as string)
        });

        res.json({
            success: true,
            data: result.emails,
            pagination: {
                page: parseInt(page as string),
                limit: parseInt(limit as string),
                total: result.total,
                totalPages: Math.ceil(result.total / parseInt(limit as string))
            }
        });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get single email
router.get('/emails/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { account } = req.query;

        if (!account) {
            return res.status(400).json({ success: false, error: 'Account ID required' });
        }

        const email = await esService.getEmailById(id, account as string);

        if (!email) {
            return res.status(404).json({ success: false, error: 'Email not found' });
        }

        res.json({ success: true, data: email });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Search emails
router.get('/emails/search', async (req, res) => {
    try {
        const { q, account, folder, category } = req.query;

        const result = await esService.searchEmails({
            query: q as string,
            accountId: account as string,
            folder: folder as string,
            category: category as string
        });

        res.json({ success: true, data: result.emails, total: result.total });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Generate suggested reply using RAG
router.post('/emails/:id/suggest-reply', async (req, res) => {
    try {
        const { id } = req.params;
        const { account } = req.query;

        if (!account) {
            return res.status(400).json({ success: false, error: 'Account ID required' });
        }

        const email = await esService.getEmailById(id, account as string);

        if (!email) {
            return res.status(404).json({ success: false, error: 'Email not found' });
        }

        const suggestedReply = await ragService.generateSuggestedReply(
            email.subject,
            email.body
        );

        res.json({ success: true, data: { suggestedReply } });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get account list (for frontend dropdown)
router.get('/accounts', async (req, res) => {
    try {
        const accounts = [
            process.env.EMAIL_ACCOUNT_1,
            process.env.EMAIL_ACCOUNT_2
        ].filter(Boolean);

        res.json({ success: true, data: accounts });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

export default router;
