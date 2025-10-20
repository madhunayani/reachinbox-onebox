export interface EmailDocument {
    id: string;  // Unique message ID from IMAP
    accountId: string;
    folder: string;
    subject: string;
    body: string;  // Plain text only
    from: string;
    to: string[];
    cc?: string[];
    date: Date;
    aiCategory: 'Interested' | 'Meeting Booked' | 'Not Interested' | 'Spam' | 'Out of Office' | 'Uncategorized';
    hasAttachments: boolean;
    indexedAt: Date;
}
