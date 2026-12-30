-- Allocate missing starter homes for profiles registered before housing was released.
-- Existing residences and their assigned serials remain untouched.
WITH missing AS (
 SELECT c.google_sub,c.start_region_code,
  ROW_NUMBER() OVER (PARTITION BY c.start_region_code ORDER BY c.google_sub) AS new_number
 FROM game_characters c
 WHERE c.start_region_code IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM game_properties p WHERE p.starter_for_sub=c.google_sub OR p.resident_sub=c.google_sub)
), maxima AS (
 SELECT region_code,MAX(unit_number) AS last_number FROM game_properties WHERE property_type='studio' GROUP BY region_code
)
INSERT INTO game_properties (region_code,property_type,unit_number,area_m2,owner_sub,resident_sub,starter_for_sub)
SELECT m.start_region_code,'studio',COALESCE(x.last_number,0)+m.new_number,16,NULL,m.google_sub,m.google_sub
FROM missing m LEFT JOIN maxima x ON x.region_code=m.start_region_code;
