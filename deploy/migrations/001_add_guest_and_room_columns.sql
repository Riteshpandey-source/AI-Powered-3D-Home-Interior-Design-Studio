-- Migration: 001_add_guest_and_room_columns.sql
-- Production PostgreSQL schema update for Cherry Gold Interiors No-Login Guest Architecture
-- Safe and idempotent: can be executed repeatedly without failing.

BEGIN;

-- 1. Add My Home 3D Studio JSON configuration column to projects
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS room_data JSONB DEFAULT NULL;

-- 2. Add guest session identification and lifecycle tracking columns to users
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS session_revoked_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- 3. Add performance indexes for guest session query and pruning operations
CREATE INDEX IF NOT EXISTS idx_users_is_guest ON users (is_guest);
CREATE INDEX IF NOT EXISTS idx_users_last_active_at ON users (last_active_at);
CREATE INDEX IF NOT EXISTS idx_users_session_revoked_at ON users (session_revoked_at);

COMMIT;

