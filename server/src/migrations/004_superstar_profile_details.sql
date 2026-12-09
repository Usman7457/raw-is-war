-- Migration 004: Rich Superstar Profile Fields, Entrance Audio Metadata & Career Timeline Milestones

ALTER TABLE superstars
  ADD COLUMN IF NOT EXISTS wrestling_style VARCHAR(120) NOT NULL DEFAULT 'All-Rounder',
  ADD COLUMN IF NOT EXISTS nationality VARCHAR(80) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS debut_date DATE DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS last_match_date DATE DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS banner_image_url TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS early_career TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pro_debut TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS career_highlights TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS major_achievements TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS retirement_status TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS entrance_theme_title VARCHAR(140) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS entrance_theme_url TEXT DEFAULT NULL;

CREATE TABLE IF NOT EXISTS superstar_milestones (
  id SERIAL PRIMARY KEY,
  superstar_id INTEGER NOT NULL REFERENCES superstars(id) ON DELETE CASCADE,
  milestone_date DATE NOT NULL,
  year_label VARCHAR(20) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  milestone_type VARCHAR(50) NOT NULL DEFAULT 'Landmark',
  sort_order INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_superstar_milestones_superstar
  ON superstar_milestones(superstar_id, milestone_date ASC);
