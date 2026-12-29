-- Receipts are durable game progress; account queries remain independent of schedule sync.
CREATE INDEX IF NOT EXISTS game_mission_claims_account_end ON game_mission_claims(google_sub, started_at+duration_ms);
