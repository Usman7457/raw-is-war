-- Migration 007: Media Records & Revoked JWT Tokens

CREATE TABLE IF NOT EXISTS media_records (
  id SERIAL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  alt_text VARCHAR(240) NOT NULL DEFAULT '',
  media_type VARCHAR(30) NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'audio')),
  entity_type VARCHAR(40) NOT NULL DEFAULT 'general' CHECK (entity_type IN ('general', 'superstar', 'rivalry', 'event', 'championship', 'story')),
  entity_id INTEGER DEFAULT NULL,
  file_name VARCHAR(255) DEFAULT NULL,
  mime_type VARCHAR(100) NOT NULL DEFAULT 'image/svg+xml',
  file_size INTEGER NOT NULL DEFAULT 0 CHECK (file_size >= 0),
  public_url TEXT NOT NULL,
  is_licensed BOOLEAN NOT NULL DEFAULT TRUE,
  license_notes TEXT NOT NULL DEFAULT 'Original RAW IS WAR asset',
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS revoked_tokens (
  id SERIAL PRIMARY KEY,
  token_hash VARCHAR(64) UNIQUE NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  revoked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_media_records_entity ON media_records(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_media_records_type ON media_records(media_type);
CREATE INDEX IF NOT EXISTS idx_revoked_tokens_hash ON revoked_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires ON revoked_tokens(expires_at);
