-- Run this in: Supabase Dashboard → SQL Editor → New Query → Paste → Run
-- Only needs to be run once.

CREATE TABLE IF NOT EXISTS otp_tokens (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email      text NOT NULL,
  code       text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS otp_tokens_email_idx   ON otp_tokens (email);
CREATE INDEX IF NOT EXISTS otp_tokens_expires_idx ON otp_tokens (expires_at);

-- Disable RLS (tokens are server-side only — never queried from browser)
ALTER TABLE otp_tokens DISABLE ROW LEVEL SECURITY;
