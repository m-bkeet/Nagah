-- Nagah Platform Cloudflare D1 Primary Schema (Database: nagah)
-- Note: server/cloudflareD1.ts also executes CREATE TABLE IF NOT EXISTS automatically on first request.

CREATE TABLE IF NOT EXISTS nagah_collections (
  name TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  item_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS nagah_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS nagah_lab_state (
  key TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_nagah_collections_updated_at ON nagah_collections(updated_at);
