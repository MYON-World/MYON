-- Keep the per-account per-field acceptance count efficient as the catalog grows.
CREATE INDEX IF NOT EXISTS game_mission_claims_account_field ON game_mission_claims(google_sub,field_id);
