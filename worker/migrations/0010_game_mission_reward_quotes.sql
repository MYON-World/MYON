-- Persist the quote at acceptance. Earlier receipts stay unchanged and have no quoted reward.
ALTER TABLE game_mission_claims ADD COLUMN reward_amount INTEGER CHECK(reward_amount>=0);
