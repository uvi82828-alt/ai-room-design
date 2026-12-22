CREATE TABLE IF NOT EXISTS cloud_room_guest_daily (
  day TEXT NOT NULL,
  guest_key TEXT NOT NULL,
  reserved_neurons INTEGER NOT NULL DEFAULT 0,
  request_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(day, guest_key)
);
CREATE INDEX IF NOT EXISTS idx_cloud_room_guest_daily_day ON cloud_room_guest_daily(day);
