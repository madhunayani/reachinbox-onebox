import axios from 'axios';
import { logger } from '../utils/logger';
import { EmailDocument } from '../models/EmailDocument';

export class WebhookService {
    private slackWebhookUrl = process.env.SLACK_WEBHOOK_URL;
    private genericWebhookUrl = process.env.GENERIC_WEBHOOK_URL;

    async notifyInterestedLead(email: EmailDocument): Promise<void> {
        // Only trigger for 'Interested' category
        if (email.aiCategory !== 'Interested') {
            return;
        }

        logger.info(`Triggering webhooks for interested lead: ${email.subject}`);

        // Send Slack notification
        if (this.slackWebhookUrl) {
            await this.sendSlackNotification(email);
        }

        // Send generic webhook
        if (this.genericWebhookUrl) {
            await this.sendGenericWebhook(email);
        }
    }

    private async sendSlackNotification(email: EmailDocument): Promise<void> {
        try {
            const payload = {
                text: `🎯 *New Interested Lead!*`,
                blocks: [
                    {
                        type: 'header',
                        text: {
                            type: 'plain_text',
                            text: '🎯 New Interested Lead Detected!'
                        }
                    },
                    {
                        type: 'section',
                        fields: [
                            {
                                type: 'mrkdwn',
                                text: `*From:*\n${email.from}`
                            },
                            {
                                type: 'mrkdwn',
                                text: `*Account:*\n${email.accountId}`
                            },
                            {
                                type: 'mrkdwn',
                                text: `*Subject:*\n${email.subject}`
                            },
                            {
                                type: 'mrkdwn',
                                text: `*Date:*\n${new Date(email.date).toLocaleString()}`
                            }
                        ]
                    },
                    {
                        type: 'section',
                        text: {
                            type: 'mrkdwn',
                            text: `*Preview:*\n${email.body.substring(0, 200)}...`
                        }
                    },
                    {
                        type: 'actions',
                        elements: [
                            {
                                type: 'button',
                                text: {
                                    type: 'plain_text',
                                    text: 'View in App'
                                },
                                url: `http://localhost:3000/email/${email.id}`,
                                style: 'primary'
                            }
                        ]
                    }
                ]
            };

            await axios.post(this.slackWebhookUrl!, payload);
            logger.info('Slack notification sent successfully');
        } catch (error: any) {
            logger.error('Error sending Slack notification:', error.message);
        }
    }

    private async sendGenericWebhook(email: EmailDocument): Promise<void> {
        try {
            const payload = {
                event: 'InterestedLead',
                timestamp: new Date().toISOString(),
                data: {
                    emailId: email.id,
                    from: email.from,
                    to: email.to,
                    subject: email.subject,
                    body: email.body,
                    accountId: email.accountId,
                    aiCategory: email.aiCategory,
                    date: email.date
                }
            };

            await axios.post(this.genericWebhookUrl!, payload, {
                headers: { 'Content-Type': 'application/json' }
            });
            
            logger.info('Generic webhook triggered successfully');
        } catch (error: any) {
            logger.error('Error sending generic webhook:', error.message);
        }
    }
}
