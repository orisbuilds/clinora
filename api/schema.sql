-- Clinora — D1 database schema
-- Apply once with:  npx wrangler d1 execute clinora --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS clients (
  slug            TEXT PRIMARY KEY,          -- scan-link code, e.g. "glow-aesthetics-austin"
  spa_name        TEXT NOT NULL,
  provider_name   TEXT,                      -- optional lead injector
  email           TEXT NOT NULL UNIQUE,      -- login username + alert address
  google_url      TEXT,                      -- direct "write a review" link
  password_hash   TEXT NOT NULL,             -- PBKDF2 hash, never the password itself
  password_salt   TEXT NOT NULL,
  active          INTEGER NOT NULL DEFAULT 1, -- 1 = live, 0 = paused
  plan            TEXT NOT NULL DEFAULT 'standard', -- standard ($299/mo + $300 setup) | annual ($2,990/yr)
  pilot_ends      TEXT,                      -- signup + 30 days; billing starts after this
  created_at      TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,              -- SHA-256 of the login session token
  slug        TEXT NOT NULL,
  created_at  TEXT DEFAULT (datetime('now')),
  expires_at  TEXT NOT NULL                  -- 30 days after login
);

CREATE TABLE IF NOT EXISTS events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  slug       TEXT NOT NULL,
  action     TEXT NOT NULL,                  -- scan | happy | unhappy
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS complaints (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  slug            TEXT NOT NULL,
  message         TEXT NOT NULL,
  name            TEXT,
  contact         TEXT,
  status          TEXT NOT NULL DEFAULT 'new', -- Phase 2: new | contacted | resolved | unresolved
  contacted_at    TEXT,
  resolved_at     TEXT,
  resolution_note TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_events_slug     ON events (slug);
CREATE INDEX IF NOT EXISTS idx_complaints_slug ON complaints (slug);
CREATE INDEX IF NOT EXISTS idx_sessions_slug   ON sessions (slug);
