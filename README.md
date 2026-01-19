# InsightFlow 🔍

**AI-Powered Feedback Intelligence Platform**

A serverless feedback aggregation and analysis tool that uses AI to classify customer feedback, detect sentiment, and calculate churn risk scores.

🔗 **Live Demo:** https://insight-flow.sarthak2001.workers.dev

---

## Features

- **AI-Powered Analysis:** Uses Llama-3 to classify feedback by sentiment, category, and urgency
- **Churn Risk Scoring:** Unique algorithm that predicts customer churn probability based on sentiment + urgency
- **Multi-Source Ingestion:** Supports feedback from Discord, GitHub, Email, Twitter, and Support tickets
- **Real-Time Dashboard:** Visual overview of feedback metrics and high-risk alerts
- **Edge Deployment:** Runs globally on Cloudflare's edge network for low latency

---

## Cloudflare Products Used

| Product | Purpose |
|---------|---------|
| **Workers** | API routing, business logic, UI serving |
| **Workers AI** | Llama-3 for sentiment analysis and classification |
| **D1 Database** | Persistent storage for feedback entries |
| **KV Storage** | Caching daily dashboard aggregates |

---

## Architecture
```
┌─────────────────────────────────────────────────────────┐
│                  Cloudflare Edge Network                │
├─────────────────────────────────────────────────────────┤
│                                                         │
│   User → Workers (Hono API) → Workers AI (Llama-3)     │
│                    ↓                                    │
│              D1 Database ← KV Cache                     │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Churn Risk Algorithm
```
Churn Risk = (1 - sentiment_value) × (urgency / 10)
```

This approach mirrors fraud detection scoring methodology—combining multiple signals to surface high-priority items for human review.

---

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Dashboard UI |
| `/analyze` | POST | Analyze and store feedback |
| `/stats` | GET | Aggregated metrics (cached) |
| `/churn-risks` | GET | High-risk feedback alerts |
| `/recent` | GET | Recent feedback stream |
| `/bulk-import` | POST | Bulk import feedback items |

---

## Local Development
```bash
# Install dependencies
npm install

# Create D1 database
npx wrangler d1 create insight-db

# Run migrations
npx wrangler d1 execute insight-db --local --file=./schema.sql

# Start dev server
npm run dev

# Deploy to production
npm run deploy
```

---

## Built With

- [Cloudflare Workers](https://workers.cloudflare.com/)
- [Hono](https://hono.dev/) - Lightweight web framework
- [Workers AI](https://developers.cloudflare.com/workers-ai/) - Llama-3 inference
- [D1](https://developers.cloudflare.com/d1/) - Serverless SQL database
- [Tailwind CSS](https://tailwindcss.com/) - Styling

---

## Author

**Sarthak Tuli**  
MS Business Analytics, Syracuse University  
[LinkedIn](https://linkedin.com/in/sarthaktuli) | sarthaktuli16@gmail.com
