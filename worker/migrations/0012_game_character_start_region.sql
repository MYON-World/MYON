-- Existing characters remain intact and can complete location selection.
ALTER TABLE game_characters ADD COLUMN start_region_code TEXT CHECK(start_region_code IS NULL OR (length(start_region_code)=10 AND start_region_code NOT GLOB '*[^0-9]*'));
