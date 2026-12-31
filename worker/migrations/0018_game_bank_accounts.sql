CREATE TABLE IF NOT EXISTS game_bank_accounts (
 google_sub TEXT PRIMARY KEY REFERENCES game_characters(google_sub),
 balance_m INTEGER NOT NULL DEFAULT 0 CHECK(balance_m>=0),
 opened_at_ms INTEGER NOT NULL
);
