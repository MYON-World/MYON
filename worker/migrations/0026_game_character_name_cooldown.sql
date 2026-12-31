-- Existing characters predate creation timestamps; use their earliest account registration as a legacy baseline.
ALTER TABLE game_characters ADD COLUMN name_changed_at_ms INTEGER NOT NULL DEFAULT 0 CHECK(name_changed_at_ms>=0);
UPDATE game_characters SET name_changed_at_ms=COALESCE((SELECT created_at FROM myon_users WHERE myon_users.google_sub=game_characters.google_sub),0);
