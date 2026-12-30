-- Keep latest completion lookups account-scoped and bounded.
CREATE INDEX IF NOT EXISTS game_mission_claims_account_end ON game_mission_claims(google_sub,started_at+duration_ms DESC,mission_id DESC);
