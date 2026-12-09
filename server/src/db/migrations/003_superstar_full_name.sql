-- Migration 003: Add full_name column to superstars

ALTER TABLE superstars
  ADD COLUMN IF NOT EXISTS full_name VARCHAR(140) NOT NULL DEFAULT '';
