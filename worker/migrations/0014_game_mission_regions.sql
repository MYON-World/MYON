-- Existing global reservations retain NULL and continue until completion.
ALTER TABLE game_mission_claims ADD COLUMN region_code TEXT;
CREATE INDEX IF NOT EXISTS game_mission_claims_region_epoch ON game_mission_claims(region_code,epoch);
