import Imap from 'node-imap';
import { simpleParser, ParsedMail } from 'mailparser';
import { logger } from '../utils/logger';
import { EmailDocument } from '../models/EmailDocument';
import { EventEmitter } from 'events';

export class ImapService extends EventEmitter {
    private imap: Imap;
    private accountId: string;
    private isConnected: boolean = false;
    private idleInterval: NodeJS.Timeout | null = null;

    constructor(config: {
        user: string;
        password: string;
        host: string;
        port?: number;
        tls?: boolean;
    }) {
        super();
        this.accountId = config.user;
        
        this.imap = new Imap({
            user: config.user,
            password: config.password,
            host: config.host,
            port: config.port || 993,
            tls: config.tls !== false,
            tlsOptions: { rejectUnauthorized: false },
            keepalive: {
                interval: 10000,
                idleInterval: 300000,
                forceNoop: false
            }
        });

        this.setupEventHandlers();
    }

    private setupEventHandlers(): void {
        this.imap.once('ready', () => this.onReady());
        this.imap.once('error', (err) => this.onError(err));
        this.imap.once('end', () => this.onEnd());
    }

    private async onReady(): Promise<void> {
        logger.info(`[${this.accountId}] IMAP connection ready`);
        this.isConnected = true;

        try {
            await this.initialSync();
            await this.startIdle();
        } catch (error) {
            logger.error(`[${this.accountId}] Error in onReady:`, error);
        }
    }

    private onError(err: Error): void {
        logger.error(`[${this.accountId}] IMAP error:`, err);
        this.isConnected = false;
        
        setTimeout(() => {
            logger.info(`[${this.accountId}] Attempting reconnection...`);
            this.connect();
        }, 5000);
    }

    private onEnd(): void {
        logger.info(`[${this.accountId}] IMAP connection ended`);
        this.isConnected = false;
        
        if (this.idleInterval) {
            clearInterval(this.idleInterval);
            this.idleInterval = null;
        }
    }

    public connect(): void {
        logger.info(`[${this.accountId}] Connecting to IMAP server...`);
        this.imap.connect();
    }

    private async initialSync(): Promise<void> {
        return new Promise((resolve, reject) => {
            this.imap.openBox('INBOX', false, async (err, box) => {
                if (err) {
                    reject(err);
                    return;
                }

                logger.info(`[${this.accountId}] Performing initial sync. Total messages: ${box.messages.total}`);

                const thirtyDaysAgo = new Date();
                thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                
                const searchCriteria = [['SINCE', thirtyDaysAgo]];

                this.imap.search(searchCriteria, (searchErr, results) => {
                    if (searchErr) {
                        reject(searchErr);
                        return;
                    }

                    if (results.length === 0) {
                        logger.info(`[${this.accountId}] No emails found in initial sync`);
                        resolve();
                        return;
                    }

                    logger.info(`[${this.accountId}] Found ${results.length} emails to sync`);

                    const fetch = this.imap.fetch(results, {
                        bodies: '',
                        struct: true
                    });

                    fetch.on('message', (msg, seqno) => {
                        this.processMessage(msg, seqno);
                    });

                    fetch.once('error', reject);
                    fetch.once('end', () => {
                        logger.info(`[${this.accountId}] Initial sync completed`);
                        resolve();
                    });
                });
            });
        });
    }

    private async startIdle(): Promise<void> {
        logger.info(`[${this.accountId}] Starting IDLE mode for real-time updates`);

        // Listen for new mail event
        this.imap.on('mail', (numNewMsgs: number) => {
            logger.info(`[${this.accountId}] New mail detected! Count: ${numNewMsgs}`);
            this.fetchNewEmails();
        });

        // Listen for message updates
        this.imap.on('update', (seqno: number, info: any) => {
            logger.info(`[${this.accountId}] Message update detected: ${seqno}`);
        });

        // Enter IDLE mode - Fixed method call
        try {
            // @ts-ignore - node-imap types are incomplete
            this.imap.idle();
        } catch (error) {
            logger.error(`[${this.accountId}] Error entering IDLE mode:`, error);
        }

        // Refresh IDLE every 28 minutes
        this.idleInterval = setInterval(() => {
            logger.info(`[${this.accountId}] Refreshing IDLE connection`);
            try {
                // Exit IDLE
                // @ts-ignore
                if (this.imap.state === 'IDLE') {
                    // @ts-ignore
                    this.imap.idle();
                }
                // Re-enter IDLE
                setTimeout(() => {
                    // @ts-ignore
                    this.imap.idle();
                }, 100);
            } catch (error) {
                logger.error(`[${this.accountId}] Error refreshing IDLE:`, error);
            }
        }, 28 * 60 * 1000);
    }

    private fetchNewEmails(): void {
        // Temporarily exit IDLE
        try {
            // @ts-ignore
            if (this.imap.state === 'IDLE') {
                // @ts-ignore
                this.imap.idle();
            }
        } catch (error) {
            logger.error(`[${this.accountId}] Error exiting IDLE:`, error);
        }

        this.imap.openBox('INBOX', false, (err, box) => {
            if (err) {
                logger.error(`[${this.accountId}] Error opening box:`, err);
                return;
            }

            this.imap.search(['UNSEEN'], (searchErr, results) => {
                if (searchErr) {
                    logger.error(`[${this.accountId}] Search error:`, searchErr);
                    // Re-enter IDLE
                    try {
                        // @ts-ignore
                        this.imap.idle();
                    } catch (e) {
                        logger.error('Error re-entering IDLE:', e);
                    }
                    return;
                }

                if (results.length === 0) {
                    // Re-enter IDLE
                    try {
                        // @ts-ignore
                        this.imap.idle();
                    } catch (e) {
                        logger.error('Error re-entering IDLE:', e);
                    }
                    return;
                }

                logger.info(`[${this.accountId}] Fetching ${results.length} new emails`);

                const fetch = this.imap.fetch(results, {
                    bodies: '',
                    struct: true,
                    markSeen: false
                });

                fetch.on('message', (msg, seqno) => {
                    this.processMessage(msg, seqno);
                });

                fetch.once('end', () => {
                    // Re-enter IDLE
                    try {
                        // @ts-ignore
                        this.imap.idle();
                    } catch (e) {
                        logger.error('Error re-entering IDLE:', e);
                    }
                });
            });
        });
    }

    private processMessage(msg: any, seqno: number): void {
        logger.info(`[${this.accountId}] Processing message #${seqno}`);

        let buffer = '';
        let attributes: any;

        msg.on('body', (stream: any) => {
            stream.on('data', (chunk: any) => {
                buffer += chunk.toString('utf8');
            });
        });

        msg.once('attributes', (attrs: any) => {
            attributes = attrs;
        });

        msg.once('end', async () => {
            try {
                const parsed: ParsedMail = await simpleParser(buffer);
                
                // ✅ FIXED: Helper functions to handle AddressObject properly
                const getAddressText = (addr: any): string => {
                    if (!addr) return '';
                    if (Array.isArray(addr)) {
                        return addr.map(a => a.text || a.address || '').join(', ');
                    }
                    return addr.text || addr.address || '';
                };

                const getAddressArray = (addr: any): string[] => {
                    if (!addr) return [];
                    if (Array.isArray(addr)) {
                        return addr.map(a => a.text || a.address || '').filter(Boolean);
                    }
                    return addr.text ? [addr.text] : (addr.address ? [addr.address] : []);
                };
                
                const emailDoc: EmailDocument = {
                    id: attributes.uid.toString(),
                    accountId: this.accountId,
                    folder: 'INBOX',
                    subject: parsed.subject || '(No Subject)',
                    body: parsed.text || parsed.html || '',
                    from: getAddressText(parsed.from),
                    to: getAddressArray(parsed.to),
                    cc: getAddressArray(parsed.cc),
                    date: parsed.date || new Date(),
                    aiCategory: 'Uncategorized',
                    hasAttachments: (parsed.attachments?.length || 0) > 0,
                    indexedAt: new Date()
                };

                this.emit('newEmail', emailDoc);

            } catch (error) {
                logger.error(`[${this.accountId}] Error parsing email #${seqno}:`, error);
            }
        });
    }

    public disconnect(): void {
        if (this.idleInterval) {
            clearInterval(this.idleInterval);
        }
        this.imap.end();
    }
}
