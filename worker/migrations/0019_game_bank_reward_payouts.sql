-- A receipt can be paid at most once, across tabs and devices.
CREATE TABLE IF NOT EXISTS game_bank_reward_payouts (
 mission_id TEXT PRIMARY KEY REFERENCES game_mission_claims(mission_id),
 google_sub TEXT NOT NULL REFERENCES game_bank_accounts(google_sub),
 amount_m INTEGER NOT NULL CHECK(amount_m>0),
 completed_at_ms INTEGER NOT NULL,
 credited_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS game_bank_reward_payouts_owner ON game_bank_reward_payouts(google_sub,credited_at_ms);
-- The trigger runs in the same transaction as the unique receipt insert.
CREATE TRIGGER IF NOT EXISTS game_bank_reward_credit
AFTER INSERT ON game_bank_reward_payouts
BEGIN
 UPDATE game_bank_accounts SET balance_m=balance_m+NEW.amount_m WHERE google_sub=NEW.google_sub;
END;
