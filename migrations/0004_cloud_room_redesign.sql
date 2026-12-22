CREATE TABLE IF NOT EXISTS cloud_room_budget_daily (
  day TEXT PRIMARY KEY,
  reserved_neurons INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cloud_room_requests (
  request_id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  room_type TEXT NOT NULL,
  style TEXT NOT NULL,
  output_size INTEGER NOT NULL,
  estimated_neurons INTEGER NOT NULL,
  status TEXT NOT NULL,
  elapsed_ms INTEGER,
  error_code TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cloud_room_requests_day ON cloud_room_requests(day);
