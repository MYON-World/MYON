-- Public fictional NPC identities, independent of player accounts.
CREATE TABLE IF NOT EXISTS game_npcs (
 npc_id TEXT PRIMARY KEY,
 region_code TEXT NOT NULL,
 facility_id TEXT NOT NULL,
 slot INTEGER NOT NULL CHECK(slot>=0),
 name TEXT NOT NULL CHECK(length(name)=3),
 gender TEXT NOT NULL CHECK(gender IN ('male','female')),
 image_key TEXT NOT NULL,
 UNIQUE(region_code,facility_id,slot),
 UNIQUE(region_code,facility_id,name)
);
