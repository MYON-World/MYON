CREATE TABLE IF NOT EXISTS game_admin_season_views (
 google_sub TEXT NOT NULL REFERENCES game_characters(google_sub),
 season_id TEXT NOT NULL,
 seen_at_ms INTEGER NOT NULL,
 PRIMARY KEY(google_sub,season_id)
);
