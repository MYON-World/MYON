-- Only mission reservation receipts; no personal progress, balance or schedule data.
CREATE TABLE IF NOT EXISTS game_mission_claims (
  mission_id TEXT PRIMARY KEY,
  epoch INTEGER NOT NULL,
  google_sub TEXT NOT NULL,
  request_id TEXT NOT NULL,
  field_id TEXT NOT NULL,
  title TEXT NOT NULL,
  duration_ms INTEGER NOT NULL,
  started_at INTEGER NOT NULL,
  UNIQUE(google_sub,request_id)
);
CREATE INDEX IF NOT EXISTS game_mission_claims_epoch ON game_mission_claims(epoch);
CREATE INDEX IF NOT EXISTS game_mission_claims_started ON game_mission_claims(started_at);
