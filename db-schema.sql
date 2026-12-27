-- Safe to run several times (npm run db:init or Supabase SQL Editor).
CREATE TABLE IF NOT EXISTS items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('book', 'game')),
  title text NOT NULL,
  creator text NOT NULL,
  description text,
  total_copies integer NOT NULL CHECK (total_copies >= 0),
  available_copies integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (available_copies BETWEEN 0 AND total_copies)
);

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  password_hash text NOT NULL,
  name text NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Emails are unique ignoring case
CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users (lower(email));

-- One row per logged-in device
CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  rotated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);

-- Hidden items are only visible to admins. NULL means visible
ALTER TABLE items ADD COLUMN IF NOT EXISTS hidden_at timestamptz;

CREATE TABLE IF NOT EXISTS loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- No CASCADE: a user with loans can't be deleted
  user_id uuid NOT NULL REFERENCES users (id),
  -- NULL once the item is permanently deleted, item_title says what it was
  item_id uuid REFERENCES items (id) ON DELETE SET NULL,
  item_title text NOT NULL,
  borrowed_at timestamptz NOT NULL DEFAULT now(),
  due_at timestamptz NOT NULL,
  returned_at timestamptz
);

-- One copy of each item per person at a time
CREATE UNIQUE INDEX IF NOT EXISTS loans_active_key ON loans (user_id, item_id) WHERE returned_at IS NULL;
CREATE INDEX IF NOT EXISTS loans_user_id_idx ON loans (user_id);
CREATE INDEX IF NOT EXISTS loans_item_id_idx ON loans (item_id);

-- Closes Supabase's public API for these tables, ours connects as the owner
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
