CREATE TABLE IF NOT EXISTS myon_metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
INSERT OR IGNORE INTO myon_metadata (key,value) VALUES ('schema_version','1');
