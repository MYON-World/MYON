-- Preserve the NPC that assigned a bank mission; legacy receipts remain unchanged.
ALTER TABLE game_mission_claims ADD COLUMN assigned_npc_id TEXT;
ALTER TABLE game_mission_claims ADD COLUMN assigned_npc_name TEXT;
ALTER TABLE game_mission_claims ADD COLUMN assigned_npc_image_key TEXT;
