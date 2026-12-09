-- Migration 006: Event Historical Significance & Championship History Details

ALTER TABLE events
  ADD COLUMN IF NOT EXISTS historical_significance TEXT NOT NULL DEFAULT '';

ALTER TABLE championships
  ADD COLUMN IF NOT EXISTS championship_history TEXT NOT NULL DEFAULT '';
