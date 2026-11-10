-- Migration Rollback: 001_rollback.sql
-- Reverts changes made by 001_add_guest_and_room_columns.sql
-- Use ONLY if roll back to legacy single-user schema is explicitly required.

BEGIN;

-- 1. Drop indexes
DROP INDEX IF EXISTS idx_users_session_revoked_at;
DROP INDEX IF EXISTS idx_users_last_active_at;
DROP INDEX IF EXISTS idx_users_is_guest;

-- 2. Drop added columns from users
ALTER TABLE users DROP COLUMN IF EXISTS session_revoked_at;
ALTER TABLE users DROP COLUMN IF EXISTS last_active_at;
ALTER TABLE users DROP COLUMN IF EXISTS is_guest;

-- 3. Drop added columns from projects
ALTER TABLE projects DROP COLUMN IF EXISTS room_data;

COMMIT;

