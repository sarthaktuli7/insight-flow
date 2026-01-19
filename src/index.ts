import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { html } from './html';

type Bindings = {
  AI: Ai;
  insight_db: D1Database;
  CACHE: KVNamespace;
};

const app = new Hono<{ Bindings: Bindings }>();

app.use('/*', cors());

// 1. SERVE THE DASHBOARD UI
app.get('/', (c) => c.html(html));

// 2. FEEDBACK ANALYSIS & INGESTION ENDPOINT
app.post('/analyze', async (c) => {
  const body = await c.req.json();
  const rawText = body.text;
  const source = body.source || 'web';
  const customerId = body.customer_id || 'anonymous';

  const messages = [
    { 
      role: "system", 
      content: `You are a product feedback classifier for a SaaS company. Analyze user feedback and return ONLY valid JSON with no markdown formatting, no code blocks, no explanatory text.

Required JSON schema:
{
  "sentiment": "Positive" | "Neutral" | "Negative",
  "sentiment_value": number between 0.0 (very negative) and 1.0 (very positive),
  "urgency": integer from 1 (low) to 10 (critical),
  "category": "Bug" | "Feature" | "Pricing" | "UX" | "Documentation"
}

Classification guidelines:
- Bug: Technical issues, errors, crashes, broken functionality
- Feature: Requests for new capabilities or enhancements
- Pricing: Cost concerns, billing issues, plan questions
- UX: Usability problems, confusing interfaces, workflow issues
- Documentation: Missing guides, unclear instructions, help requests`
    },
    { role: "user", content: `Analyze this feedback: "${rawText}"` }
  ];

  let analysis;
  try {
    const aiRes: any = await c.env.AI.run('@cf/meta/llama-3-8b-instruct', { messages });
    
    let cleanJson = aiRes.response
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/gi, '')
      .replace(/^\s*[\r\n]/gm, '')
      .trim();
    
    const jsonStart = cleanJson.indexOf('{');
    const jsonEnd = cleanJson.lastIndexOf('}') + 1;
    if (jsonStart !== -1 && jsonEnd > jsonStart) {
      cleanJson = cleanJson.substring(jsonStart, jsonEnd);
    }
    
    analysis = JSON.parse(cleanJson);
  } catch (e) {
    analysis = {
      sentiment: "Neutral",
      sentiment_value: 0.5,
      urgency: 5,
      category: "UX"
    };
  }

  const sentimentRisk = 1 - (analysis.sentiment_value || 0.5);
  const urgencyWeight = (analysis.urgency || 5) / 10;
  const churnRisk = Math.round(sentimentRisk * urgencyWeight * 100) / 100;

  const { success } = await c.env.insight_db.prepare(`
    INSERT INTO feedback_logs 
    (source, raw_text, sentiment_score, sentiment_value, category, urgency, churn_risk, customer_id) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)
  .bind(
    source,
    rawText, 
    analysis.sentiment, 
    analysis.sentiment_value,
    analysis.category, 
    analysis.urgency,
    churnRisk,
    customerId
  )
  .run();

  const today = new Date().toISOString().split('T')[0];
  await c.env.CACHE.delete(`stats-${today}`);

  return c.json({ 
    input: rawText,
    source: source,
    analysis: {
      ...analysis,
      churn_risk: churnRisk
    },
    saved: success 
  });
});

// 3. DASHBOARD STATISTICS (CACHED)
app.get('/stats', async (c) => {
  const today = new Date().toISOString().split('T')[0];
  const cacheKey = `stats-${today}`;
  
  const cached = await c.env.CACHE.get(cacheKey);
  if (cached) {
    return c.json({ ...JSON.parse(cached), cached: true });
  }

  const [sentimentStats, categoryStats, urgencyStats, totalCount] = await Promise.all([
    c.env.insight_db.prepare(`
      SELECT sentiment_score, COUNT(*) as count 
      FROM feedback_logs 
      GROUP BY sentiment_score
    `).all(),
    
    c.env.insight_db.prepare(`
      SELECT category, COUNT(*) as count, AVG(urgency) as avg_urgency
      FROM feedback_logs 
      GROUP BY category
      ORDER BY count DESC
    `).all(),
    
    c.env.insight_db.prepare(`
      SELECT 
        CASE 
          WHEN urgency <= 3 THEN 'Low'
          WHEN urgency <= 6 THEN 'Medium'
          WHEN urgency <= 8 THEN 'High'
          ELSE 'Critical'
        END as urgency_level,
        COUNT(*) as count
      FROM feedback_logs
      GROUP BY urgency_level
    `).all(),
    
    c.env.insight_db.prepare(`SELECT COUNT(*) as total FROM feedback_logs`).first()
  ]);

  const stats = {
    total_feedback: totalCount?.total || 0,
    sentiment_distribution: sentimentStats.results,
    category_breakdown: categoryStats.results,
    urgency_distribution: urgencyStats.results,
    generated_at: new Date().toISOString()
  };

  await c.env.CACHE.put(cacheKey, JSON.stringify(stats), { expirationTtl: 3600 });

  return c.json({ ...stats, cached: false });
});

// 4. CHURN RISK ALERTS
app.get('/churn-risks', async (c) => {
  const limit = parseInt(c.req.query('limit') || '10');
  
  const results = await c.env.insight_db.prepare(`
    SELECT 
      id,
      source,
      raw_text,
      sentiment_score,
      category,
      urgency,
      churn_risk,
      customer_id,
      created_at
    FROM feedback_logs
    WHERE churn_risk > 0.3
    ORDER BY churn_risk DESC, created_at DESC
    LIMIT ?
  `).bind(limit).all();

  const customerRisks = new Map<string, number>();
  for (const row of results.results as any[]) {
    const current = customerRisks.get(row.customer_id) || 0;
    customerRisks.set(row.customer_id, current + row.churn_risk);
  }

  return c.json({
    high_risk_feedback: results.results,
    customers_at_risk: Array.from(customerRisks.entries())
      .map(([id, risk]) => ({ customer_id: id, cumulative_risk: Math.round(risk * 100) / 100 }))
      .sort((a, b) => b.cumulative_risk - a.cumulative_risk)
      .slice(0, 5),
    threshold_used: 0.3,
    total_alerts: results.results.length
  });
});

// 5. RECENT FEEDBACK STREAM
app.get('/recent', async (c) => {
  const limit = parseInt(c.req.query('limit') || '20');
  
  const results = await c.env.insight_db.prepare(`
    SELECT * FROM feedback_logs 
    ORDER BY created_at DESC 
    LIMIT ?
  `).bind(limit).all();

  return c.json({ feedback: results.results });
});

// 6. BULK IMPORT (For Demo Data)
app.post('/bulk-import', async (c) => {
  const { items } = await c.req.json();
  let imported = 0;

  for (const item of items) {
    try {
      const messages = [
        { 
          role: "system", 
          content: `You are a feedback classifier. Return ONLY valid JSON: {"sentiment": "Positive"|"Neutral"|"Negative", "sentiment_value": 0.0-1.0, "urgency": 1-10, "category": "Bug"|"Feature"|"Pricing"|"UX"|"Documentation"}`
        },
        { role: "user", content: `Classify: "${item.text}"` }
      ];

      const aiRes: any = await c.env.AI.run('@cf/meta/llama-3-8b-instruct', { messages });
      
      let analysis;
      try {
        const clean = aiRes.response.replace(/```json|```/g, '').trim();
        const start = clean.indexOf('{');
        const end = clean.lastIndexOf('}') + 1;
        analysis = JSON.parse(clean.substring(start, end));
      } catch {
        analysis = { sentiment: "Neutral", sentiment_value: 0.5, urgency: 5, category: "UX" };
      }

      const churnRisk = Math.round((1 - analysis.sentiment_value) * (analysis.urgency / 10) * 100) / 100;

      await c.env.insight_db.prepare(`
        INSERT INTO feedback_logs (source, raw_text, sentiment_score, sentiment_value, category, urgency, churn_risk, customer_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        item.source || 'import',
        item.text,
        analysis.sentiment,
        analysis.sentiment_value,
        analysis.category,
        analysis.urgency,
        churnRisk,
        item.customer_id || `customer-${Math.floor(Math.random() * 100)}`
      ).run();

      imported++;
    } catch (e) {
      console.error('Failed to import item:', e);
    }
  }

  return c.json({ imported, total: items.length });
});

export default app;