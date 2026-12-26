-- WinBuzz Admin Panel — SQLite schema (runtime database used by the app).
-- The MySQL / MariaDB equivalent (same tables, types and indexes) lives in
-- sql/winbuzz_admin.mysql.sql and can be generated from the live state via
-- GET /admin/api/export-sql.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'client',
  parent_id INTEGER,
  phone TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  credit_ref REAL NOT NULL DEFAULT 0,
  balance REAL NOT NULL DEFAULT 0,
  exposure REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  min_bet REAL NOT NULL DEFAULT 100,
  max_bet REAL NOT NULL DEFAULT 50000,
  max_profit REAL NOT NULL DEFAULT 100000,
  match_odds_max REAL NOT NULL DEFAULT 50000,
  bookmaker_max REAL NOT NULL DEFAULT 25000,
  fancy_max REAL NOT NULL DEFAULT 25000,
  share_match_odds REAL NOT NULL DEFAULT 20,
  share_bookmaker REAL NOT NULL DEFAULT 30,
  share_fancy REAL NOT NULL DEFAULT 30,
  share_casino REAL NOT NULL DEFAULT 20
);
CREATE INDEX IF NOT EXISTS idx_users_parent ON users(parent_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  competition TEXT NOT NULL DEFAULT '',
  sport_id INTEGER NOT NULL DEFAULT 4,
  sport_name TEXT NOT NULL DEFAULT '',
  open_date TEXT,
  inplay INTEGER NOT NULL DEFAULT 0,
  bet_allow INTEGER NOT NULL DEFAULT 1,
  bm_active INTEGER NOT NULL DEFAULT 1,
  fancy_active INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'local',
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS bets (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  event_id INTEGER NOT NULL,
  event_name TEXT NOT NULL DEFAULT '',
  competition TEXT NOT NULL DEFAULT '',
  sport_id INTEGER NOT NULL DEFAULT 4,
  market TEXT NOT NULL DEFAULT 'Match Odds',
  fancy_id TEXT,
  fancy_name TEXT,
  runner TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'back',
  odds REAL NOT NULL DEFAULT 0,
  stake REAL NOT NULL DEFAULT 0,
  exposure REAL NOT NULL DEFAULT 0,
  pl REAL,
  status TEXT NOT NULL DEFAULT 'matched',
  created_at TEXT NOT NULL,
  settled_at TEXT,
  deleted_at TEXT,
  deleted_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_bets_user ON bets(user_id);
CREATE INDEX IF NOT EXISTS idx_bets_event ON bets(event_id);
CREATE INDEX IF NOT EXISTS idx_bets_status ON bets(status);
CREATE INDEX IF NOT EXISTS idx_bets_fancy ON bets(event_id, fancy_id);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL DEFAULT 'adjustment',
  description TEXT NOT NULL DEFAULT '',
  credit REAL NOT NULL DEFAULT 0,
  debit REAL NOT NULL DEFAULT 0,
  ref TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ledger_user ON ledger_entries(user_id, created_at);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL DEFAULT 'deposit',
  amount REAL NOT NULL DEFAULT 0,
  method TEXT NOT NULL DEFAULT 'UPI',
  ref TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  processed_at TEXT,
  processed_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_tx_user ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_tx_status ON transactions(status);

CREATE TABLE IF NOT EXISTS casino_games (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT '',
  min_bet REAL NOT NULL DEFAULT 10,
  max_bet REAL NOT NULL DEFAULT 5000,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS casino_results (
  id INTEGER PRIMARY KEY,
  game_id INTEGER NOT NULL,
  game TEXT NOT NULL,
  result TEXT NOT NULL,
  round_id TEXT NOT NULL DEFAULT '',
  declared_by TEXT NOT NULL DEFAULT 'admin',
  declared_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_casino_results_game ON casino_results(game_id);

CREATE TABLE IF NOT EXISTS notices (
  id INTEGER PRIMARY KEY,
  text TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS favorites (
  event_id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_settings (
  event_id INTEGER PRIMARY KEY,
  inplay INTEGER,
  bet_allow INTEGER,
  bm_active INTEGER,
  fancy_active INTEGER,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS market_odds (
  event_id INTEGER NOT NULL,
  bucket TEXT NOT NULL,
  runner_key TEXT NOT NULL,
  back_odds REAL,
  lay_odds REAL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (event_id, bucket, runner_key)
);

CREATE TABLE IF NOT EXISTS meta (
  meta_key TEXT PRIMARY KEY,
  meta_value TEXT NOT NULL
);
