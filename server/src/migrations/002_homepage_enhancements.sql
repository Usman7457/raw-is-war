-- Migration 002: Homepage Enhancements (career_period, rivalry_period, event posters, championship legends, stories)

ALTER TABLE superstars
  ADD COLUMN IF NOT EXISTS career_period VARCHAR(60) NOT NULL DEFAULT '1995–Present';

ALTER TABLE events
  ADD COLUMN IF NOT EXISTS poster_url TEXT DEFAULT NULL;

ALTER TABLE rivalries
  ADD COLUMN IF NOT EXISTS rivalry_period VARCHAR(60) NOT NULL DEFAULT '';

ALTER TABLE championships
  ADD COLUMN IF NOT EXISTS legend_story TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS record_holder_note VARCHAR(220) NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS stories (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(140) UNIQUE NOT NULL,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'Rivalry Feature',
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  author VARCHAR(100) NOT NULL DEFAULT 'RAW IS WAR Editorial',
  read_time_minutes INTEGER NOT NULL DEFAULT 5 CHECK (read_time_minutes >= 1),
  cover_image TEXT DEFAULT NULL,
  published_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  featured BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_stories_slug ON stories(slug);
CREATE INDEX IF NOT EXISTS idx_stories_published_at ON stories(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_stories_featured ON stories(featured);
