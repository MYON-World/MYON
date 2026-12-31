-- Server-authoritative first studio leases; one occupied offering per region.
CREATE TABLE game_property_leases (
 google_sub TEXT PRIMARY KEY REFERENCES game_characters(google_sub),
 region_code TEXT NOT NULL CHECK(length(region_code)=10),
 listing_id TEXT NOT NULL,
 unit_number INTEGER NOT NULL CHECK(unit_number>0),
 area_m2 INTEGER NOT NULL CHECK(area_m2>0),
 tenant_name TEXT NOT NULL,
 title TEXT NOT NULL,
 deposit_m INTEGER NOT NULL CHECK(deposit_m>=0),
 rent_m INTEGER NOT NULL CHECK(rent_m>0),
 signed_at_ms INTEGER NOT NULL,
 next_due_at_ms INTEGER NOT NULL CHECK(next_due_at_ms>signed_at_ms),
 paid_months INTEGER NOT NULL DEFAULT 1 CHECK(paid_months>=1),
 UNIQUE(region_code,listing_id)
);
CREATE INDEX game_property_leases_due ON game_property_leases(next_due_at_ms);
CREATE TABLE game_property_rent_payments (
 google_sub TEXT NOT NULL REFERENCES game_property_leases(google_sub),
 period INTEGER NOT NULL CHECK(period>=0),
 due_at_ms INTEGER NOT NULL,
 paid_at_ms INTEGER NOT NULL,
 amount_m INTEGER NOT NULL CHECK(amount_m>0),
 next_due_at_ms INTEGER NOT NULL,
 PRIMARY KEY(google_sub,period)
);
-- The insert and its trigger updates are one SQLite statement: no partial
-- debit, double occupancy or dropped starter residence if any step fails.
CREATE TRIGGER game_property_lease_activate AFTER INSERT ON game_property_leases
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM game_bank_accounts WHERE google_sub=NEW.google_sub AND balance_m>=NEW.deposit_m+NEW.rent_m) THEN RAISE(ABORT,'LEASE_FUNDS') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM game_properties WHERE resident_sub=NEW.google_sub AND starter_for_sub=NEW.google_sub) THEN RAISE(ABORT,'LEASE_STARTER_REQUIRED') END;
 UPDATE game_bank_accounts SET balance_m=balance_m-NEW.deposit_m-NEW.rent_m WHERE google_sub=NEW.google_sub;
 UPDATE game_properties SET resident_sub=NULL WHERE resident_sub=NEW.google_sub;
 INSERT INTO game_properties(region_code,property_type,unit_number,area_m2,owner_sub,resident_sub,starter_for_sub)
 VALUES(NEW.region_code,'studio',NEW.unit_number,NEW.area_m2,NULL,NEW.google_sub,NULL);
 INSERT INTO game_property_rent_payments(google_sub,period,due_at_ms,paid_at_ms,amount_m,next_due_at_ms)
 VALUES(NEW.google_sub,0,NEW.signed_at_ms,NEW.signed_at_ms,NEW.rent_m,NEW.next_due_at_ms);
END;
CREATE TRIGGER game_property_rent_settle AFTER INSERT ON game_property_rent_payments WHEN NEW.period>0
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM game_property_leases WHERE google_sub=NEW.google_sub AND paid_months=NEW.period AND rent_m=NEW.amount_m AND next_due_at_ms=NEW.due_at_ms AND NEW.paid_at_ms>=NEW.due_at_ms AND NEW.next_due_at_ms>NEW.due_at_ms) THEN RAISE(ABORT,'RENT_PERIOD') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM game_bank_accounts WHERE google_sub=NEW.google_sub AND balance_m>=NEW.amount_m) THEN RAISE(ABORT,'RENT_FUNDS') END;
 UPDATE game_bank_accounts SET balance_m=balance_m-NEW.amount_m WHERE google_sub=NEW.google_sub;
 UPDATE game_property_leases SET paid_months=paid_months+1,next_due_at_ms=NEW.next_due_at_ms WHERE google_sub=NEW.google_sub;
END;
