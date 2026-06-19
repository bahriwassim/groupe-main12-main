-- STEP 1: CHECK CURRENT CONSTRAINTS (To see what's actually there)
SELECT conname, pg_get_constraintdef(con.oid) 
FROM pg_constraint con
INNER JOIN pg_class rel ON rel.oid = con.conrelid
WHERE rel.relname = 'production_validations';

-- STEP 2: APPLY THE FIX
BEGIN;

-- Drop standard names
ALTER TABLE production_validations DROP CONSTRAINT IF EXISTS production_validations_validation_type_check CASCADE;
ALTER TABLE production_validations DROP CONSTRAINT IF EXISTS production_validations_status_check CASCADE;

-- Drop ANY check constraint just in case they have weird names
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (SELECT conname FROM pg_constraint con
              INNER JOIN pg_class rel ON rel.oid = con.conrelid
              WHERE rel.relname = 'production_validations' AND con.contype = 'c') 
    LOOP
        EXECUTE 'ALTER TABLE production_validations DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname) || ' CASCADE';
    END LOOP;
END $$;

-- Add the correct ones
ALTER TABLE production_validations 
ADD CONSTRAINT production_validations_validation_type_check 
CHECK (validation_type IN ('production', 'hygiene', 'qualite', 'quantite', 'delivery'));

ALTER TABLE production_validations 
ADD CONSTRAINT production_validations_status_check 
CHECK (status IN ('en_attente', 'valide', 'non_conforme'));

COMMIT;

-- STEP 3: VERIFY AGAIN (You should see 'hygiene' in the result below)
SELECT conname, pg_get_constraintdef(con.oid) 
FROM pg_constraint con
INNER JOIN pg_class rel ON rel.oid = con.conrelid
WHERE rel.relname = 'production_validations';
