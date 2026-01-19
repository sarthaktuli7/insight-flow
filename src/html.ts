export const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>InsightFlow | AI-Powered Feedback Intelligence</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    .gradient-bg { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); }
    .card { background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); }
    .risk-high { border-left: 4px solid #ef4444; }
    .risk-medium { border-left: 4px solid #f59e0b; }
    .risk-low { border-left: 4px solid #10b981; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
    .loading { animation: pulse 1.5s infinite; }
  </style>
</head>
<body class="gradient-bg min-h-screen text-white font-sans">
  
  <header class="border-b border-gray-700 px-6 py-4">
    <div class="max-w-7xl mx-auto flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-orange-400">InsightFlow</h1>
        <p class="text-sm text-gray-400">AI-Powered Feedback Intelligence Platform</p>
      </div>
      <div class="flex gap-4">
        <button onclick="loadStats()" class="text-sm bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded transition">
          Refresh Stats
        </button>
        <button onclick="loadDemoData()" class="text-sm bg-orange-600 hover:bg-orange-500 px-4 py-2 rounded transition">
          Load Demo Data
        </button>
      </div>
    </div>
  </header>

  <main class="max-w-7xl mx-auto p-6">
    
    <div class="grid grid-cols-4 gap-4 mb-8">
      <div class="card rounded-lg p-4">
        <p class="text-xs text-gray-400 uppercase tracking-wide">Total Feedback</p>
        <p id="stat-total" class="text-3xl font-bold text-white mt-1">--</p>
      </div>
      <div class="card rounded-lg p-4">
        <p class="text-xs text-gray-400 uppercase tracking-wide">Negative Sentiment</p>
        <p id="stat-negative" class="text-3xl font-bold text-red-400 mt-1">--</p>
      </div>
      <div class="card rounded-lg p-4">
        <p class="text-xs text-gray-400 uppercase tracking-wide">Critical Urgency</p>
        <p id="stat-critical" class="text-3xl font-bold text-yellow-400 mt-1">--</p>
      </div>
      <div class="card rounded-lg p-4">
        <p class="text-xs text-gray-400 uppercase tracking-wide">Churn Alerts</p>
        <p id="stat-churn" class="text-3xl font-bold text-orange-400 mt-1">--</p>
      </div>
    </div>

    <div class="grid grid-cols-3 gap-6">
      
      <div class="col-span-1">
        <div class="card rounded-lg p-6">
          <h2 class="text-lg font-semibold mb-4">Analyze Feedback</h2>
          
          <div class="mb-4">
            <label class="text-xs text-gray-400 uppercase">Source</label>
            <select id="source" class="w-full mt-1 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white">
              <option value="discord">Discord</option>
              <option value="github">GitHub</option>
              <option value="email">Email</option>
              <option value="twitter">Twitter/X</option>
              <option value="support">Support Ticket</option>
            </select>
          </div>
          
          <div class="mb-4">
            <label class="text-xs text-gray-400 uppercase">Customer ID (optional)</label>
            <input id="customer-id" type="text" placeholder="e.g., cust-12345" 
              class="w-full mt-1 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white">
          </div>
          
          <div class="mb-4">
            <label class="text-xs text-gray-400 uppercase">Feedback Content</label>
            <textarea id="feedback-input" rows="5" 
              class="w-full mt-1 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white resize-none"
              placeholder="Paste customer feedback here..."></textarea>
          </div>
          
          <button onclick="analyzeFeedback()" id="analyze-btn"
            class="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded transition">
            Analyze & Ingest
          </button>
          
          <div id="result" class="hidden mt-6 p-4 bg-gray-800 rounded border border-gray-600">
            <h3 class="text-sm font-semibold text-orange-400 mb-3">Analysis Result</h3>
            <div class="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span class="text-gray-400">Sentiment:</span>
                <span id="res-sentiment" class="ml-2 font-medium">--</span>
              </div>
              <div>
                <span class="text-gray-400">Category:</span>
                <span id="res-category" class="ml-2 font-medium">--</span>
              </div>
              <div>
                <span class="text-gray-400">Urgency:</span>
                <span id="res-urgency" class="ml-2 font-medium">--</span>
              </div>
              <div>
                <span class="text-gray-400">Churn Risk:</span>
                <span id="res-churn" class="ml-2 font-medium">--</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-span-1">
        <div class="card rounded-lg p-6 h-full">
          <h2 class="text-lg font-semibold mb-4 flex items-center gap-2">
            <span class="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
            Churn Risk Alerts
          </h2>
          <div id="churn-alerts" class="space-y-3 max-h-96 overflow-y-auto">
            <p class="text-gray-500 text-sm">Loading alerts...</p>
          </div>
        </div>
      </div>

      <div class="col-span-1">
        <div class="card rounded-lg p-6 h-full">
          <h2 class="text-lg font-semibold mb-4">Recent Feedback</h2>
          <div id="recent-feed" class="space-y-3 max-h-96 overflow-y-auto">
            <p class="text-gray-500 text-sm">Loading...</p>
          </div>
        </div>
      </div>

    </div>
  </main>

  <script>
    document.addEventListener('DOMContentLoaded', () => {
      loadStats();
      loadChurnAlerts();
      loadRecentFeedback();
    });

    async function analyzeFeedback() {
      const btn = document.getElementById('analyze-btn');
      const text = document.getElementById('feedback-input').value;
      const source = document.getElementById('source').value;
      const customerId = document.getElementById('customer-id').value;

      if (!text.trim()) {
        alert('Please enter feedback text');
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Analyzing...';
      btn.classList.add('opacity-50');

      try {
        const res = await fetch('/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, source, customer_id: customerId || undefined })
        });
        
        const data = await res.json();
        
        document.getElementById('res-sentiment').textContent = data.analysis.sentiment;
        document.getElementById('res-category').textContent = data.analysis.category;
        document.getElementById('res-urgency').textContent = data.analysis.urgency + '/10';
        document.getElementById('res-churn').textContent = (data.analysis.churn_risk * 100).toFixed(0) + '%';
        
        const churnEl = document.getElementById('res-churn');
        churnEl.className = 'ml-2 font-medium ' + 
          (data.analysis.churn_risk > 0.5 ? 'text-red-400' : 
           data.analysis.churn_risk > 0.3 ? 'text-yellow-400' : 'text-green-400');
        
        document.getElementById('result').classList.remove('hidden');
        
        loadStats();
        loadChurnAlerts();
        loadRecentFeedback();
        
        document.getElementById('feedback-input').value = '';
        
      } catch (e) {
        alert('Analysis failed: ' + e.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Analyze & Ingest';
        btn.classList.remove('opacity-50');
      }
    }

    async function loadStats() {
      try {
        const res = await fetch('/stats');
        const data = await res.json();
        
        document.getElementById('stat-total').textContent = data.total_feedback || 0;
        
        const negative = data.sentiment_distribution?.find(s => s.sentiment_score === 'Negative');
        document.getElementById('stat-negative').textContent = negative?.count || 0;
        
        const critical = data.urgency_distribution?.find(u => u.urgency_level === 'Critical');
        document.getElementById('stat-critical').textContent = critical?.count || 0;
        
      } catch (e) {
        console.error('Failed to load stats:', e);
      }
    }

    async function loadChurnAlerts() {
      try {
        const res = await fetch('/churn-risks?limit=10');
        const data = await res.json();
        
        document.getElementById('stat-churn').textContent = data.total_alerts || 0;
        
        const container = document.getElementById('churn-alerts');
        
        if (!data.high_risk_feedback?.length) {
          container.innerHTML = '<p class="text-gray-500 text-sm">No high-risk feedback detected</p>';
          return;
        }
        
        container.innerHTML = data.high_risk_feedback.map(item => {
          const riskClass = item.churn_risk > 0.5 ? 'risk-high' : item.churn_risk > 0.3 ? 'risk-medium' : 'risk-low';
          return \`
            <div class="bg-gray-800 p-3 rounded \${riskClass}">
              <div class="flex justify-between items-start mb-2">
                <span class="text-xs bg-gray-700 px-2 py-1 rounded">\${item.source}</span>
                <span class="text-xs font-bold \${item.churn_risk > 0.5 ? 'text-red-400' : 'text-yellow-400'}">
                  \${(item.churn_risk * 100).toFixed(0)}% risk
                </span>
              </div>
              <p class="text-sm text-gray-300 line-clamp-2">\${item.raw_text}</p>
              <div class="mt-2 flex gap-2 text-xs text-gray-500">
                <span>\${item.category}</span>
                <span>•</span>
                <span>Urgency: \${item.urgency}/10</span>
              </div>
            </div>
          \`;
        }).join('');
        
      } catch (e) {
        console.error('Failed to load churn alerts:', e);
      }
    }

    async function loadRecentFeedback() {
      try {
        const res = await fetch('/recent?limit=10');
        const data = await res.json();
        
        const container = document.getElementById('recent-feed');
        
        if (!data.feedback?.length) {
          container.innerHTML = '<p class="text-gray-500 text-sm">No feedback yet</p>';
          return;
        }
        
        container.innerHTML = data.feedback.map(item => {
          const sentimentColor = item.sentiment_score === 'Positive' ? 'text-green-400' : 
                                 item.sentiment_score === 'Negative' ? 'text-red-400' : 'text-gray-400';
          return \`
            <div class="bg-gray-800 p-3 rounded">
              <div class="flex justify-between items-start mb-2">
                <span class="text-xs bg-gray-700 px-2 py-1 rounded">\${item.source}</span>
                <span class="text-xs \${sentimentColor}">\${item.sentiment_score}</span>
              </div>
              <p class="text-sm text-gray-300 line-clamp-2">\${item.raw_text}</p>
            </div>
          \`;
        }).join('');
        
      } catch (e) {
        console.error('Failed to load recent feedback:', e);
      }
    }

    async function loadDemoData() {
      const demoItems = [
        { source: 'discord', text: 'The API keeps timing out when I try to deploy. This is blocking our entire team launch!', customer_id: 'enterprise-001' },
        { source: 'github', text: 'Feature request: Add support for custom domains in the free tier. Would love this!', customer_id: 'startup-042' },
        { source: 'email', text: 'I have been charged twice this month. Please refund immediately or I will dispute with my bank.', customer_id: 'enterprise-001' },
        { source: 'twitter', text: 'Just migrated to @Cloudflare Workers and wow the cold start times are incredible!', customer_id: 'indie-dev-88' },
        { source: 'support', text: 'Documentation for D1 bindings is confusing. Spent 2 hours figuring out the wrangler.toml syntax.', customer_id: 'startup-042' },
        { source: 'discord', text: 'Is there any way to increase the CPU time limit? 50ms is not enough for our ML inference.', customer_id: 'ml-startup-12' },
        { source: 'github', text: 'Bug: wrangler dev crashes when using KV bindings with special characters in keys', customer_id: 'contributor-99' },
        { source: 'email', text: 'Considering cancelling our Enterprise plan. Support response times have been very slow lately.', customer_id: 'enterprise-055' },
        { source: 'twitter', text: 'Workers AI is a game changer for edge inference. Built a sentiment analyzer in 20 minutes!', customer_id: 'ai-enthusiast' },
        { source: 'support', text: 'How do I set up cron triggers? The docs mention it but I cannot find the configuration example.', customer_id: 'new-user-777' },
        { source: 'discord', text: 'URGENT: Our production site is down. Workers returning 502 errors across all regions!', customer_id: 'enterprise-001' },
        { source: 'email', text: 'Thanks for the quick resolution on our billing issue. Great customer service!', customer_id: 'smb-client-33' }
      ];

      const btn = event.target;
      btn.disabled = true;
      btn.textContent = 'Loading...';

      try {
        const res = await fetch('/bulk-import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: demoItems })
        });
        
        const data = await res.json();
        alert('Imported ' + data.imported + ' of ' + data.total + ' demo items');
        
        loadStats();
        loadChurnAlerts();
        loadRecentFeedback();
        
      } catch (e) {
        alert('Failed to load demo data: ' + e.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Load Demo Data';
      }
    }
  </script>
</body>
</html>
`;