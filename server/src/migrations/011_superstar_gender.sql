-- Incremental migration: Add non-destructive gender classification for Male / Female superstars

ALTER TABLE superstars
  ADD COLUMN IF NOT EXISTS gender VARCHAR(20) NOT NULL DEFAULT 'Male';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'superstars_gender_check'
  ) THEN
    ALTER TABLE superstars
      ADD CONSTRAINT superstars_gender_check CHECK (gender IN ('Male', 'Female'));
  END IF;
END $$;

UPDATE superstars
SET gender = 'Female'
WHERE division = 'Women''s'
   OR slug IN (
     'elena-valkyrie-vasquez',
     'sloane-sovereign-blackwood',
     'aj-lee',
     'alexa-bliss',
     'charlotte-flair',
     'nikki-bella',
     'paige',
     'rhea-ripley',
     'stephanie-mcmahon'
   );

CREATE INDEX IF NOT EXISTS idx_superstars_gender ON superstars(gender);
