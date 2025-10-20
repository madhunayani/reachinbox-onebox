# 📧 ReachInbox AI Email Onebox

> Real-time email management platform with AI-powered categorization and intelligent reply suggestions

![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

## 🎯 Overview

ReachInbox AI Email Onebox is an intelligent email management system that automatically syncs, categorizes, and generates AI-powered replies for your emails in real-time using Google Gemini AI, Elasticsearch, and Qdrant vector database.

## ✨ Features

- 🔄 **Real-time IMAP IDLE Synchronization** - Instant email sync from multiple Gmail accounts
- 🤖 **AI-Powered Email Categorization** - Automatic classification using Google Gemini 2.0
  - ✅ Interested
  - 📅 Meeting Booked
  - ❌ Not Interested
  - 🚫 Spam
  - 🏖️ Out of Office
- 🔍 **Full-Text Search** - Lightning-fast search powered by Elasticsearch
- 💬 **RAG-Based AI Reply Suggestions** - Context-aware responses using Qdrant vector database
- 📊 **Real-time Analytics Dashboard** - Beautiful stats and insights
- 🔔 **Webhook Notifications** - Slack and custom webhook integration
- 🎨 **Modern UI/UX** - Professional, responsive interface

## 🛠️ Tech Stack

| Category | Technology |
|----------|-----------|
| Backend | Node.js, TypeScript, Express.js |
| AI/ML | Google Gemini API (gemini-2.0-flash-exp) |
| Search Engine | Elasticsearch 7.17 |
| Vector Database | Qdrant |
| Email Protocol | IMAP IDLE (node-imap) |
| Frontend | Vanilla JavaScript, HTML5, CSS3 |
| Containerization | Docker, Docker Compose |

## 📋 Prerequisites

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **Docker Desktop** ([Download](https://www.docker.com/products/docker-desktop))
- **Gmail account** with 2-Step Verification enabled
- **Google AI API Key** ([Get it here](https://aistudio.google.com/app/apikey))

## 🚀 Quick Start

### 1. Clone the repository

git clone https://github.com/madhunayani/reachinbox-onebox.git <br/>
cd reachinbox-onebox


### 2. Install dependencies
npm install


### 3. Configure environment variables

Create a `.env` file in the project root:

Email Configuration
EMAIL_ACCOUNT_1=your-email@gmail.com
EMAIL_PASSWORD_1=your-16-char-app-password
EMAIL_HOST_1=imap.gmail.com

Optional: Second Email Account
EMAIL_ACCOUNT_2=
EMAIL_PASSWORD_2=
EMAIL_HOST_2=

Elasticsearch
ELASTICSEARCH_NODE=http://localhost:9200

Qdrant Vector Database
QDRANT_URL=http://localhost:6333

Google Gemini AI (Required)
GEMINI_API_KEY=your-gemini-api-key-here

Webhook Configuration (Optional)
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
GENERIC_WEBHOOK_URL=https://webhook.site/your-unique-url

Server Configuration
PORT=3000
NODE_ENV=development


### 4. Setup Gmail App Password

1. Enable 2-Step Verification: https://myaccount.google.com/security
2. Create App Password: https://myaccount.google.com/apppasswords
3. Select **Mail** → **Other (Custom name)** → Type "ReachInbox"
4. Copy the 16-character password (remove spaces)
5. Paste in `.env` as `EMAIL_PASSWORD_1`

### 5. Get Gemini API Key

1. Visit: https://aistudio.google.com/app/apikey
2. Click "Create API Key"
3. Copy the key and paste in `.env` as `GEMINI_API_KEY`

### 6. Start Docker services

docker-compose up -d



This starts:
- Elasticsearch on port 9200
- Qdrant on port 6333

### 7. Run the application

npm run dev


### 8. Open in browser

Navigate to: [**http://localhost:3000**](http://localhost:3000)

🎉 **You're all set!**

## 📚 API Documentation

### Base URL
http://localhost:3000/api



### Endpoints

#### Get All Emails
GET /api/emails?limit=50&from=0


**Query Parameters:**
- `limit` - Number of emails to fetch (default: 50)
- `from` - Offset for pagination (default: 0)
- `q` - Search query (optional)
- `account` - Filter by email account (optional)
- `category` - Filter by AI category (optional)

**Response:**
{
"success": true,
"data": [
{
"id": "12345",
"accountId": "user@gmail.com",
"subject": "Meeting Request",
"from": "client@company.com",
"aiCategory": "Meeting Booked",
"date": "2025-10-19T10:30:00Z"
}
],
"pagination": {
"total": 250,
"page": 1,
"totalPages": 5
}
}


#### Get Single Email
GET /api/emails/:id?account=email@example.com


#### Generate AI Reply
POST /api/emails/:id/suggest-reply?account=email@example.com


**Response:**
{
"success": true,
"data": {
"suggestedReply": "Thank you for your interest in our product..."
}
}


#### Get Connected Accounts
GET /api/accounts


#### Health Check
GET /health


#### Test Webhooks
POST /test-webhook
POST /test-slack


## 🏗️ Project Structure

reachinbox-onebox/
├── src/
│ ├── config/ # Configuration files
│ │ ├── elasticsearch.ts # Elasticsearch client setup
│ │ ├── qdrant.ts # Qdrant vector DB setup
│ │ └── gemini.ts # Google Gemini AI config
│ ├── services/ # Business logic
│ │ ├── imapService.ts # IMAP IDLE email sync
│ │ ├── elasticsearchService.ts # Search operations
│ │ ├── aiCategorizationService.ts # AI categorization
│ │ ├── ragService.ts # RAG reply generation
│ │ └── webhookService.ts # Webhook notifications
│ ├── models/ # TypeScript interfaces
│ │ └── EmailDocument.ts # Email data model
│ ├── routes/ # API routes
│ │ └── emailRoutes.ts # Email endpoints
│ ├── utils/ # Utilities
│ │ └── logger.ts # Winston logger
│ ├── data/ # Static data
│ │ └── productKnowledge.ts # RAG knowledge base
│ └── server.ts # Main entry point
├── public/ # Frontend files
│ └── index.html # Dashboard UI
├── docker-compose.yml # Docker services config
├── tsconfig.json # TypeScript configuration
├── package.json # Node dependencies
├── .env # Environment variables (create this)
├── .env.example # Environment template
├── .gitignore # Git ignore rules
└── README.md # This file




## 🎬 Features Demo

### Real-time Email Synchronization
- Emails sync automatically via IMAP IDLE
- No manual refresh needed
- Supports multiple Gmail accounts simultaneously

### AI-Powered Categorization
Each email is automatically categorized:
- **Interested** - Potential leads showing interest
- **Meeting Booked** - Confirmed meetings/calls
- **Not Interested** - Rejections or opt-outs
- **Spam** - Promotional/irrelevant emails
- **Out of Office** - Auto-responders

### Smart Search & Filtering
- Full-text search across subject, body, sender
- Filter by category, account, date
- Instant results powered by Elasticsearch

### AI Reply Suggestions
- Context-aware responses using RAG
- Based on product knowledge base
- Powered by Google Gemini AI

### Webhook Integrations
- Slack notifications for interested leads
- Custom webhook support (webhook.site)
- Real-time alerts for priority emails

## 🧪 Testing

### Test Generic Webhook
curl -X POST http://localhost:3000/test-webhook

Then check: https://webhook.site

### Test Slack Webhook
curl -X POST http://localhost:3000/test-slack

Then check your Slack channel

### Test with Real Email
1. Send email to your configured Gmail account
2. Subject: "I'm interested in your product!"
3. Body: "Please send me more information about pricing."
4. Watch it appear in dashboard with AI category
5. Check Slack for notification (if configured)

### Test AI Reply Generation
1. Open http://localhost:3000
2. Click on any email
3. Click "🤖 Suggest AI Reply" button
4. AI-generated response appears instantly

## 🐛 Troubleshooting

### IMAP Authentication Failed
**Problem:** "Invalid credentials (Failure)"

**Solutions:**
- Ensure 2-Step Verification is enabled in Google Account
- Use App Password, NOT regular Gmail password
- Enable IMAP in Gmail Settings → Forwarding and POP/IMAP
- Check for typos in `.env` file (no spaces in password)

### Elasticsearch Connection Error
**Problem:** Cannot connect to Elasticsearch

**Solutions:**
Check if containers are running
docker ps

Restart Docker containers
docker-compose restart

Check Elasticsearch logs
docker logs es-onebox

Verify Elasticsearch is accessible
curl http://localhost:9200




### Gemini API Rate Limit
**Problem:** "Rate limit hit, implementing backoff"

**Details:**
- Free tier: 15 requests per minute
- App automatically retries with backoff
- Initial sync may be slow due to limits

**Solutions:**
- Wait for initial sync to complete (10-20 minutes)
- Upgrade to Gemini Pro for higher limits
- Reduce number of emails to sync (adjust date range)

### Emails Not Appearing
**Problem:** Dashboard shows "No emails found"

**Solutions:**
1. Check if app is running: `npm run dev`
2. Check Docker containers: `docker ps`
3. Check console logs for errors
4. Verify `.env` credentials are correct
5. Send a test email and wait 30 seconds

### Webhooks Not Triggering
**Problem:** No Slack/webhook notifications

**Solutions:**
1. Verify webhook URLs in `.env`
2. Test manually: `curl -X POST http://localhost:3000/test-slack`
3. Check email is categorized as "Interested"
4. Review console logs for webhook errors

## 📝 Environment Variables

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `EMAIL_ACCOUNT_1` | Yes | Primary Gmail address | `user@gmail.com` |
| `EMAIL_PASSWORD_1` | Yes | Gmail app password | `abcdefghijklmnop` |
| `EMAIL_HOST_1` | Yes | IMAP host | `imap.gmail.com` |
| `EMAIL_ACCOUNT_2` | No | Secondary Gmail address | `user2@gmail.com` |
| `EMAIL_PASSWORD_2` | No | Secondary app password | `qrstuvwxyz123456` |
| `EMAIL_HOST_2` | No | Secondary IMAP host | `imap.gmail.com` |
| `GEMINI_API_KEY` | Yes | Google AI API key | `AIzaSy...` |
| `ELASTICSEARCH_NODE` | Yes | Elasticsearch URL | `http://localhost:9200` |
| `QDRANT_URL` | Yes | Qdrant URL | `http://localhost:6333` |
| `SLACK_WEBHOOK_URL` | No | Slack webhook for notifications | `https://hooks.slack.com/...` |
| `GENERIC_WEBHOOK_URL` | No | Custom webhook URL | `https://webhook.site/...` |
| `PORT` | No | Server port | `3000` |
| `NODE_ENV` | No | Environment | `development` |

## 🔧 Development

### Build for Production

Compile TypeScript
npm run build

Start production server
npm start



### Run Tests
npm start


### Linting
npm run lint


### Docker Commands

Start services
docker-compose up -d

Stop services
docker-compose down

View logs
docker-compose logs -f

Restart specific service
docker-compose restart elasticsearch



## 📦 Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with nodemon |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Start production server |
| `npm test` | Run tests (if configured) |
| `npm run lint` | Run ESLint |

## 🚀 Deployment

### Deploy to Railway.app

1. Push code to GitHub
2. Visit https://railway.app
3. Click "New Project" → "Deploy from GitHub"
4. Select your repository
5. Add environment variables from `.env`
6. Deploy!

### Deploy to Render.com

1. Push code to GitHub
2. Visit https://render.com
3. Click "New" → "Web Service"
4. Connect GitHub repository
5. Configure environment variables
6. Deploy!

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.


MIT License

Copyright (c) 2025 Madhu Nayani

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.



## 👨‍💻 Author

**Madhu Nayani**
- Email: madhunayani12@gmail.com
- GitHub: [@madhunayani](https://github.com/madhunayani)
- LinkedIn: [Madhu Nayani](https://linkedin.com/in/madhunayani)

## 🙏 Acknowledgments

- [Google Gemini AI](https://ai.google.dev/) - AI-powered categorization and reply generation
- [Elasticsearch](https://www.elastic.co/) - Full-text search engine
- [Qdrant](https://qdrant.tech/) - Vector database for RAG
- [ReachInbox](https://reachinbox.com) - Assignment and inspiration
- [Node-IMAP](https://github.com/mscdex/node-imap) - IMAP protocol implementation

## 📞 Support

For support, email madhunayani12@gmail.com or open an issue on GitHub.

## 🎯 Roadmap

- [ ] Add email threading/conversation view
- [ ] Support for more email providers (Outlook, Yahoo)
- [ ] Email scheduling and templates
- [ ] Advanced analytics and reporting
- [ ] Mobile app (React Native)
- [ ] Multi-language support
- [ ] Email sentiment analysis
- [ ] Auto-reply automation

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

⭐ **If you found this project helpful, please consider giving it a star!** ⭐

Made with ❤️ by [Madhu Nayani](https://github.com/madhunayani)
