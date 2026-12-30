-- Region-scoped property identities, with independent ownership and occupancy.
CREATE TABLE IF NOT EXISTS game_properties (
 region_code TEXT NOT NULL CHECK(length(region_code)=10),
 property_type TEXT NOT NULL CHECK(property_type IN ('studio','officetel','apartment','house')),
 unit_number INTEGER NOT NULL CHECK(unit_number>0),
 area_m2 INTEGER NOT NULL CHECK(area_m2>0),
 owner_sub TEXT REFERENCES game_characters(google_sub),
 resident_sub TEXT UNIQUE REFERENCES game_characters(google_sub),
 starter_for_sub TEXT UNIQUE REFERENCES game_characters(google_sub),
 PRIMARY KEY(region_code,property_type,unit_number)
);
