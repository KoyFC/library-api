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
