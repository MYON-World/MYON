CREATE TABLE IF NOT EXISTS game_characters (
 google_sub TEXT PRIMARY KEY REFERENCES myon_users(google_sub),
 name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 24),
 gender TEXT NOT NULL CHECK(gender IN ('male','female'))
);
