-- Incremental Migration 008: Article drafts & source references, plus optional match_date

ALTER TABLE matches
  ADD COLUMN IF NOT EXISTS match_date DATE DEFAULT NULL;

ALTER TABLE stories
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published')),
  ADD COLUMN IF NOT EXISTS source_references TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_stories_status ON stories(status);
