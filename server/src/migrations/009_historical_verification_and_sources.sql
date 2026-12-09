-- Incremental Migration 009: Historical Source References & Verification Guardrails
-- Safe, non-destructive additions on existing raw-is-war schema.

ALTER TABLE superstars
  ADD COLUMN IF NOT EXISTS source_references TEXT,
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(30) NOT NULL DEFAULT 'verified',
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE rivalries
  ADD COLUMN IF NOT EXISTS source_references TEXT,
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(30) NOT NULL DEFAULT 'verified',
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE events
  ADD COLUMN IF NOT EXISTS source_references TEXT,
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(30) NOT NULL DEFAULT 'verified',
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE matches
  ADD COLUMN IF NOT EXISTS source_references TEXT,
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(30) NOT NULL DEFAULT 'verified',
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE championships
  ADD COLUMN IF NOT EXISTS source_references TEXT,
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(30) NOT NULL DEFAULT 'verified',
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE championship_reigns
  ADD COLUMN IF NOT EXISTS source_references TEXT,
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(30) NOT NULL DEFAULT 'verified';

ALTER TABLE stories
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(30) NOT NULL DEFAULT 'verified';

CREATE INDEX IF NOT EXISTS idx_superstars_published_verified ON superstars (is_published, verification_status);
CREATE INDEX IF NOT EXISTS idx_rivalries_published_verified ON rivalries (is_published, verification_status);
CREATE INDEX IF NOT EXISTS idx_events_published_verified ON events (is_published, verification_status);
CREATE INDEX IF NOT EXISTS idx_championships_published_verified ON championships (is_published, verification_status);
