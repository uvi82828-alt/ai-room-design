CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, email TEXT NOT NULL, message TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS generation_usage (account_id TEXT NOT NULL, period_start TEXT NOT NULL, request_key TEXT NOT NULL, request_fingerprint TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('reserved','completed','released')), created_at TEXT NOT NULL, PRIMARY KEY(account_id, request_key));
CREATE INDEX IF NOT EXISTS generation_usage_period_status ON generation_usage(account_id, period_start, status);
