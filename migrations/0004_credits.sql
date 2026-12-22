-- Credit ledger. account_id follows generation_usage.account_id; this schema does not
-- define how an authenticated user is mapped to that identifier. Bind that identity
-- contract in application code before issuing balances or accepting payment events.
CREATE TABLE IF NOT EXISTS account_credit_balances (
  account_id TEXT PRIMARY KEY,
  balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at TEXT NOT NULL
);

-- Signed delta and resulting balance make grants and debits auditable. A nullable
-- provider_event_id supports non-provider transactions; when present it is globally
-- unique so replaying a provider event cannot create a second ledger entry.
CREATE TABLE IF NOT EXISTS credit_transactions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('purchase', 'generation', 'adjustment')),
  amount INTEGER NOT NULL CHECK (amount <> 0),
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed')),
  provider_event_id TEXT UNIQUE,
  created_at TEXT NOT NULL,
  details TEXT,
  FOREIGN KEY (account_id) REFERENCES account_credit_balances(account_id)
);

CREATE INDEX IF NOT EXISTS credit_transactions_account_created
  ON credit_transactions(account_id, created_at);
CREATE INDEX IF NOT EXISTS credit_transactions_status
  ON credit_transactions(status);
