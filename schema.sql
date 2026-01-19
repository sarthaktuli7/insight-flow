DROP TABLE IF EXISTS feedback_logs;

CREATE TABLE feedback_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT DEFAULT 'web',
    raw_text TEXT NOT NULL,
    sentiment_score TEXT,
    sentiment_value REAL,
    category TEXT,
    urgency INTEGER,
    churn_risk REAL,
    customer_id TEXT DEFAULT 'anonymous',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_churn_risk ON feedback_logs(churn_risk DESC);
CREATE INDEX idx_created_at ON feedback_logs(created_at DESC);