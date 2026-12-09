-- RAW IS WAR - PostgreSQL Relational Schema
-- Migration 001: Initial Schema with Foreign Keys, Constraints & Indexes

CREATE TABLE IF NOT EXISTS schema_migrations (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) UNIQUE NOT NULL,
  applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 1. Admin & Editor Users
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(60) UNIQUE NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'editor')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Historical Eras
CREATE TABLE IF NOT EXISTS eras (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(80) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  years_label VARCHAR(40) NOT NULL,
  start_year INTEGER NOT NULL,
  end_year INTEGER,
  description TEXT NOT NULL,
  accent_color VARCHAR(20) NOT NULL DEFAULT '#DC2626',
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 3. Superstars
CREATE TABLE IF NOT EXISTS superstars (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  moniker VARCHAR(150) NOT NULL DEFAULT '',
  height VARCHAR(30) NOT NULL DEFAULT '6''2"',
  weight_lbs INTEGER NOT NULL DEFAULT 240 CHECK (weight_lbs > 0),
  hometown VARCHAR(120) NOT NULL DEFAULT 'Unknown Parts',
  alignment VARCHAR(20) NOT NULL DEFAULT 'Face' CHECK (alignment IN ('Face', 'Heel', 'Tweener')),
  status VARCHAR(30) NOT NULL DEFAULT 'Legend' CHECK (status IN ('Active', 'Legend', 'Hall of Fame', 'Retired')),
  division VARCHAR(40) NOT NULL DEFAULT 'Heavyweight',
  era_id INTEGER REFERENCES eras(id) ON DELETE SET NULL,
  debut_year INTEGER NOT NULL DEFAULT 1995,
  bio TEXT NOT NULL,
  finisher VARCHAR(120) NOT NULL,
  signature_moves TEXT[] NOT NULL DEFAULT '{}',
  wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses INTEGER NOT NULL DEFAULT 0 CHECK (losses >= 0),
  draws INTEGER NOT NULL DEFAULT 0 CHECK (draws >= 0),
  accent_color VARCHAR(20) NOT NULL DEFAULT '#DC2626',
  archetype VARCHAR(40) NOT NULL DEFAULT 'brawler' CHECK (archetype IN ('brawler', 'technician', 'highflyer', 'powerhouse', 'hardcore', 'showman')),
  image_url TEXT DEFAULT NULL,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Championships
CREATE TABLE IF NOT EXISTS championships (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  short_name VARCHAR(60) NOT NULL,
  division VARCHAR(60) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Retired')),
  weight_class VARCHAR(60) NOT NULL DEFAULT 'Openweight',
  established_year INTEGER NOT NULL,
  retired_year INTEGER DEFAULT NULL,
  belt_tier VARCHAR(30) NOT NULL DEFAULT 'world' CHECK (belt_tier IN ('world', 'secondary', 'tag', 'hardcore', 'womens')),
  prestige_score INTEGER NOT NULL DEFAULT 90 CHECK (prestige_score BETWEEN 1 AND 100),
  description TEXT NOT NULL,
  image_url TEXT DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Championship Reigns
CREATE TABLE IF NOT EXISTS championship_reigns (
  id SERIAL PRIMARY KEY,
  championship_id INTEGER NOT NULL REFERENCES championships(id) ON DELETE CASCADE,
  superstar_id INTEGER NOT NULL REFERENCES superstars(id) ON DELETE CASCADE,
  reign_number INTEGER NOT NULL DEFAULT 1 CHECK (reign_number >= 1),
  won_date DATE NOT NULL,
  lost_date DATE DEFAULT NULL,
  days_held INTEGER NOT NULL DEFAULT 0 CHECK (days_held >= 0),
  won_at_event_name VARCHAR(150) NOT NULL,
  lost_at_event_name VARCHAR(150) DEFAULT NULL,
  notes TEXT DEFAULT '',
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Events
CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(140) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  tagline VARCHAR(220) NOT NULL DEFAULT '',
  event_type VARCHAR(40) NOT NULL DEFAULT 'Pay-Per-View' CHECK (event_type IN ('Pay-Per-View', 'Weekly Showdown', 'Arena Special', 'Tournament')),
  event_date DATE NOT NULL,
  venue VARCHAR(150) NOT NULL,
  city VARCHAR(100) NOT NULL,
  country VARCHAR(80) NOT NULL DEFAULT 'USA',
  attendance INTEGER NOT NULL DEFAULT 15000 CHECK (attendance >= 0),
  era_id INTEGER REFERENCES eras(id) ON DELETE SET NULL,
  summary TEXT NOT NULL,
  poster_theme VARCHAR(30) NOT NULL DEFAULT 'crimson' CHECK (poster_theme IN ('crimson', 'gold', 'steel', 'inferno')),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Rivalries
CREATE TABLE IF NOT EXISTS rivalries (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(140) UNIQUE NOT NULL,
  title VARCHAR(180) NOT NULL,
  subtitle VARCHAR(240) NOT NULL DEFAULT '',
  era_id INTEGER REFERENCES eras(id) ON DELETE SET NULL,
  start_year INTEGER NOT NULL,
  end_year INTEGER DEFAULT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Classic' CHECK (status IN ('Classic', 'Ongoing', 'Resolved')),
  intensity_rating INTEGER NOT NULL DEFAULT 9 CHECK (intensity_rating BETWEEN 1 AND 10),
  summary TEXT NOT NULL,
  outcome TEXT NOT NULL DEFAULT '',
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Rivalry Participants
CREATE TABLE IF NOT EXISTS rivalry_participants (
  id SERIAL PRIMARY KEY,
  rivalry_id INTEGER NOT NULL REFERENCES rivalries(id) ON DELETE CASCADE,
  superstar_id INTEGER NOT NULL REFERENCES superstars(id) ON DELETE CASCADE,
  side VARCHAR(5) NOT NULL DEFAULT 'A' CHECK (side IN ('A', 'B')),
  role_label VARCHAR(80) NOT NULL DEFAULT 'Challenger',
  UNIQUE (rivalry_id, superstar_id)
);

-- 9. Rivalry Key Moments (Timeline)
CREATE TABLE IF NOT EXISTS rivalry_moments (
  id SERIAL PRIMARY KEY,
  rivalry_id INTEGER NOT NULL REFERENCES rivalries(id) ON DELETE CASCADE,
  event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
  moment_date DATE NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  significance_order INTEGER NOT NULL DEFAULT 1
);

-- 10. Matches (Linked to Events, Rivalries, Championships)
CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  rivalry_id INTEGER REFERENCES rivalries(id) ON DELETE SET NULL,
  championship_id INTEGER REFERENCES championships(id) ON DELETE SET NULL,
  match_order INTEGER NOT NULL DEFAULT 1,
  match_type VARCHAR(60) NOT NULL DEFAULT 'Singles',
  stipulation VARCHAR(180) NOT NULL DEFAULT 'Standard Rules',
  title_on_line BOOLEAN NOT NULL DEFAULT FALSE,
  duration_minutes INTEGER NOT NULL DEFAULT 15 CHECK (duration_minutes >= 1),
  rating NUMERIC(3, 1) NOT NULL DEFAULT 4.0 CHECK (rating BETWEEN 0.0 AND 5.0),
  summary TEXT NOT NULL DEFAULT '',
  winner_id INTEGER REFERENCES superstars(id) ON DELETE SET NULL
);

-- 11. Match Participants
CREATE TABLE IF NOT EXISTS match_participants (
  id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  superstar_id INTEGER NOT NULL REFERENCES superstars(id) ON DELETE CASCADE,
  team_number INTEGER NOT NULL DEFAULT 1,
  is_winner BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (match_id, superstar_id)
);

-- 12. Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  subject VARCHAR(180) NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'General Inquiry' CHECK (category IN ('General Inquiry', 'Rivalry Submission', 'Archival Correction', 'Media & Licensing')),
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'archived')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance & search
CREATE INDEX IF NOT EXISTS idx_superstars_slug ON superstars(slug);
CREATE INDEX IF NOT EXISTS idx_superstars_era_id ON superstars(era_id);
CREATE INDEX IF NOT EXISTS idx_superstars_alignment ON superstars(alignment);
CREATE INDEX IF NOT EXISTS idx_superstars_status ON superstars(status);
CREATE INDEX IF NOT EXISTS idx_superstars_featured ON superstars(featured);

CREATE INDEX IF NOT EXISTS idx_championships_slug ON championships(slug);
CREATE INDEX IF NOT EXISTS idx_championship_reigns_champ ON championship_reigns(championship_id);
CREATE INDEX IF NOT EXISTS idx_championship_reigns_superstar ON championship_reigns(superstar_id);
CREATE INDEX IF NOT EXISTS idx_championship_reigns_current ON championship_reigns(is_current);

CREATE INDEX IF NOT EXISTS idx_events_slug ON events(slug);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date DESC);
CREATE INDEX IF NOT EXISTS idx_events_era_id ON events(era_id);
CREATE INDEX IF NOT EXISTS idx_events_featured ON events(featured);

CREATE INDEX IF NOT EXISTS idx_rivalries_slug ON rivalries(slug);
CREATE INDEX IF NOT EXISTS idx_rivalries_era_id ON rivalries(era_id);
CREATE INDEX IF NOT EXISTS idx_rivalries_featured ON rivalries(featured);
CREATE INDEX IF NOT EXISTS idx_rivalry_participants_rivalry ON rivalry_participants(rivalry_id);
CREATE INDEX IF NOT EXISTS idx_rivalry_participants_superstar ON rivalry_participants(superstar_id);
CREATE INDEX IF NOT EXISTS idx_rivalry_moments_rivalry ON rivalry_moments(rivalry_id);

CREATE INDEX IF NOT EXISTS idx_matches_event_id ON matches(event_id);
CREATE INDEX IF NOT EXISTS idx_matches_rivalry_id ON matches(rivalry_id);
CREATE INDEX IF NOT EXISTS idx_matches_championship_id ON matches(championship_id);
CREATE INDEX IF NOT EXISTS idx_match_participants_match ON match_participants(match_id);
CREATE INDEX IF NOT EXISTS idx_match_participants_superstar ON match_participants(superstar_id);

CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON contact_messages(created_at DESC);
