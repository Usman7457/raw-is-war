-- Incremental Migration 010: SEO & Database Query Performance Indexes
-- Composite and partial indexes for public listing, featured carousel, and archive relationship joins.

CREATE INDEX IF NOT EXISTS idx_superstars_featured_published
  ON superstars (featured DESC, id ASC)
  WHERE is_published = TRUE AND verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_superstars_slug_verified
  ON superstars (slug)
  WHERE is_published = TRUE AND verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_rivalries_featured_intensity
  ON rivalries (featured DESC, intensity_rating DESC, id ASC)
  WHERE is_published = TRUE AND verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_events_date_verified
  ON events (event_date DESC)
  WHERE is_published = TRUE AND verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_matches_event_rivalry_order
  ON matches (event_id, rivalry_id, match_order DESC);

CREATE INDEX IF NOT EXISTS idx_matches_championship_id
  ON matches (championship_id);

CREATE INDEX IF NOT EXISTS idx_championship_reigns_champ_won
  ON championship_reigns (championship_id, won_date DESC)
  WHERE verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_championship_reigns_superstar_won
  ON championship_reigns (superstar_id, won_date DESC)
  WHERE verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_stories_published_date
  ON stories (featured DESC, published_at DESC)
  WHERE status = 'published' AND verification_status = 'verified';
