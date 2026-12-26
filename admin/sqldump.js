// MySQL / MariaDB dump generator for the WinBuzz admin panel.
// Produces a complete, importable SQL file (schema + all current data) that
// mirrors the runtime SQLite tables. Used by /admin/api/export-sql and by
// `npm run export:sql` (scripts/export-sql.js -> sql/winbuzz_admin.mysql.sql).

const SCHEMA = `
DROP TABLE IF EXISTS \`market_odds\`;
CREATE TABLE \`market_odds\` (
  \`event_id\` BIGINT UNSIGNED NOT NULL,
  \`bucket\` VARCHAR(64) NOT NULL,
  \`runner_key\` VARCHAR(191) NOT NULL,
  \`back_odds\` DECIMAL(8,2) DEFAULT NULL,
  \`lay_odds\` DECIMAL(8,2) DEFAULT NULL,
  \`updated_at\` DATETIME NOT NULL,
  PRIMARY KEY (\`event_id\`,\`bucket\`,\`runner_key\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`event_settings\`;
CREATE TABLE \`event_settings\` (
  \`event_id\` BIGINT UNSIGNED NOT NULL,
  \`inplay\` TINYINT(1) DEFAULT NULL,
  \`bet_allow\` TINYINT(1) DEFAULT NULL,
  \`bm_active\` TINYINT(1) DEFAULT NULL,
  \`fancy_active\` TINYINT(1) DEFAULT NULL,
  \`updated_at\` DATETIME NOT NULL,
  PRIMARY KEY (\`event_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`favorites\`;
CREATE TABLE \`favorites\` (
  \`event_id\` BIGINT UNSIGNED NOT NULL,
  \`created_at\` DATETIME NOT NULL,
  PRIMARY KEY (\`event_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`meta\`;
CREATE TABLE \`meta\` (
  \`meta_key\` VARCHAR(100) NOT NULL,
  \`meta_value\` LONGTEXT NOT NULL,
  PRIMARY KEY (\`meta_key\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`settings\`;
CREATE TABLE \`settings\` (
  \`setting_key\` VARCHAR(100) NOT NULL,
  \`setting_value\` JSON NOT NULL,
  PRIMARY KEY (\`setting_key\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`notices\`;
CREATE TABLE \`notices\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`text\` TEXT NOT NULL,
  \`active\` TINYINT(1) NOT NULL DEFAULT 1,
  \`created_at\` DATETIME NOT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`casino_results\`;
CREATE TABLE \`casino_results\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`game_id\` BIGINT UNSIGNED NOT NULL,
  \`game\` VARCHAR(100) NOT NULL,
  \`result\` VARCHAR(100) NOT NULL,
  \`round_id\` VARCHAR(40) NOT NULL DEFAULT '',
  \`declared_by\` VARCHAR(50) NOT NULL DEFAULT 'admin',
  \`declared_at\` DATETIME NOT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`casino_results_game_id_index\` (\`game_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`casino_games\`;
CREATE TABLE \`casino_games\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`name\` VARCHAR(100) NOT NULL,
  \`provider\` VARCHAR(100) NOT NULL DEFAULT '',
  \`min_bet\` DECIMAL(14,2) NOT NULL DEFAULT 10.00,
  \`max_bet\` DECIMAL(14,2) NOT NULL DEFAULT 5000.00,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'active',
  \`created_at\` DATETIME NOT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`transactions\`;
CREATE TABLE \`transactions\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`user_id\` BIGINT UNSIGNED NOT NULL,
  \`type\` VARCHAR(20) NOT NULL DEFAULT 'deposit',
  \`amount\` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  \`method\` VARCHAR(50) NOT NULL DEFAULT 'UPI',
  \`ref\` VARCHAR(120) NOT NULL DEFAULT '',
  \`note\` VARCHAR(255) NOT NULL DEFAULT '',
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'pending',
  \`created_at\` DATETIME NOT NULL,
  \`processed_at\` DATETIME DEFAULT NULL,
  \`processed_by\` VARCHAR(50) DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`transactions_user_id_index\` (\`user_id\`),
  KEY \`transactions_status_index\` (\`status\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`ledger_entries\`;
CREATE TABLE \`ledger_entries\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`user_id\` BIGINT UNSIGNED NOT NULL,
  \`type\` VARCHAR(30) NOT NULL DEFAULT 'adjustment',
  \`description\` VARCHAR(500) NOT NULL DEFAULT '',
  \`credit\` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  \`debit\` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  \`ref\` VARCHAR(120) DEFAULT NULL,
  \`created_at\` DATETIME NOT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`ledger_entries_user_id_created_at_index\` (\`user_id\`,\`created_at\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`bets\`;
CREATE TABLE \`bets\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`user_id\` BIGINT UNSIGNED NOT NULL,
  \`event_id\` BIGINT UNSIGNED NOT NULL,
  \`event_name\` VARCHAR(255) NOT NULL DEFAULT '',
  \`competition\` VARCHAR(255) NOT NULL DEFAULT '',
  \`sport_id\` INT NOT NULL DEFAULT 4,
  \`market\` VARCHAR(30) NOT NULL DEFAULT 'Match Odds',
  \`fancy_id\` VARCHAR(64) DEFAULT NULL,
  \`fancy_name\` VARCHAR(255) DEFAULT NULL,
  \`runner\` VARCHAR(255) NOT NULL DEFAULT '',
  \`type\` VARCHAR(10) NOT NULL DEFAULT 'back',
  \`odds\` DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  \`stake\` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  \`exposure\` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  \`pl\` DECIMAL(14,2) DEFAULT NULL,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'matched',
  \`created_at\` DATETIME NOT NULL,
  \`settled_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  \`deleted_by\` VARCHAR(50) DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`bets_user_id_index\` (\`user_id\`),
  KEY \`bets_event_id_index\` (\`event_id\`),
  KEY \`bets_status_index\` (\`status\`),
  KEY \`bets_event_id_fancy_id_index\` (\`event_id\`,\`fancy_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`events\`;
CREATE TABLE \`events\` (
  \`id\` BIGINT UNSIGNED NOT NULL,
  \`name\` VARCHAR(255) NOT NULL,
  \`competition\` VARCHAR(255) NOT NULL DEFAULT '',
  \`sport_id\` INT NOT NULL DEFAULT 4,
  \`sport_name\` VARCHAR(50) NOT NULL DEFAULT '',
  \`open_date\` DATETIME DEFAULT NULL,
  \`inplay\` TINYINT(1) NOT NULL DEFAULT 0,
  \`bet_allow\` TINYINT(1) NOT NULL DEFAULT 1,
  \`bm_active\` TINYINT(1) NOT NULL DEFAULT 1,
  \`fancy_active\` TINYINT(1) NOT NULL DEFAULT 0,
  \`source\` VARCHAR(20) NOT NULL DEFAULT 'local',
  \`created_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS \`users\`;
CREATE TABLE \`users\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`username\` VARCHAR(50) NOT NULL,
  \`password\` VARCHAR(255) NOT NULL,
  \`name\` VARCHAR(120) NOT NULL,
  \`role\` VARCHAR(20) NOT NULL DEFAULT 'client',
  \`parent_id\` BIGINT UNSIGNED DEFAULT NULL,
  \`phone\` VARCHAR(30) NOT NULL DEFAULT '',
  \`city\` VARCHAR(80) NOT NULL DEFAULT '',
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'active',
  \`credit_ref\` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  \`balance\` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  \`exposure\` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  \`created_at\` DATETIME NOT NULL,
  \`min_bet\` DECIMAL(14,2) NOT NULL DEFAULT 100.00,
  \`max_bet\` DECIMAL(14,2) NOT NULL DEFAULT 50000.00,
  \`max_profit\` DECIMAL(14,2) NOT NULL DEFAULT 100000.00,
  \`match_odds_max\` DECIMAL(14,2) NOT NULL DEFAULT 50000.00,
  \`bookmaker_max\` DECIMAL(14,2) NOT NULL DEFAULT 25000.00,
  \`fancy_max\` DECIMAL(14,2) NOT NULL DEFAULT 25000.00,
  \`share_match_odds\` DECIMAL(5,2) NOT NULL DEFAULT 20.00,
  \`share_bookmaker\` DECIMAL(5,2) NOT NULL DEFAULT 30.00,
  \`share_fancy\` DECIMAL(5,2) NOT NULL DEFAULT 30.00,
  \`share_casino\` DECIMAL(5,2) NOT NULL DEFAULT 20.00,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`users_username_unique\` (\`username\`),
  KEY \`users_parent_id_index\` (\`parent_id\`),
  KEY \`users_role_index\` (\`role\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`.trim();

function q(v) {
  if (v == null) return 'NULL';
  return "'" + String(v)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\0/g, '\\0') + "'";
}
function int(v, d = 0) {
  const x = Number(v);
  return Number.isFinite(x) ? String(Math.trunc(x)) : String(d);
}
function dec(v, d = 0) {
  const x = Number(v);
  return Number.isFinite(x) ? String(Math.round(x * 100) / 100) : String(d);
}
function bool(v) { return v ? '1' : '0'; }
function dt(iso) {
  if (!iso) return 'NULL';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'NULL';
  return q(d.toISOString().slice(0, 19).replace('T', ' '));
}

function insertBlock(table, cols, rows) {
  if (!rows.length) return `-- (no rows in \`${table}\`)\n`;
  const header = `INSERT INTO \`${table}\` (${cols.map((c) => '`' + c + '`').join(', ')}) VALUES`;
  return `${header}\n${rows.map((r) => '  (' + r.join(', ') + ')').join(',\n')};\n`;
}

function buildMysqlDump(state) {
  const now = new Date().toISOString();
  const maxId = (rows, key = 'id') => (rows || []).reduce((m, r) => Math.max(m, Number(r[key]) || 0), 0);
  const nextIds = state.nextIds || {};
  const nextUser = Math.max(Number(nextIds.user) || 0, maxId(state.users) + 1);
  const nextBet = Math.max(Number(nextIds.bet) || 0, maxId(state.bets) + 1);
  const nextLedger = Math.max(Number(nextIds.ledger) || 0, maxId(state.ledger) + 1);
  const nextTx = Math.max(Number(nextIds.tx) || 0, maxId(state.transactions) + 1);
  const nextResult = Math.max(Number(nextIds.casinoResult) || 0, maxId(state.casinoResults) + 1);
  const nextNotice = Math.max(Number(nextIds.notice) || 0, maxId(state.notices) + 1);
  const nextGame = maxId(state.casinoGames) + 1;

  const out = [];
  out.push('-- WinBuzz Admin Panel — MySQL / MariaDB schema + data dump');
  out.push('-- Generated: ' + now);
  out.push('-- Import:    mysql -u root -p < winbuzz_admin.mysql.sql');
  out.push('-- Compatible with MySQL 8.x / MariaDB 10.4+ (InnoDB, utf8mb4)');
  out.push('');
  out.push('SET NAMES utf8mb4;');
  out.push('SET FOREIGN_KEY_CHECKS = 0;');
  out.push("SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';");
  out.push("SET time_zone = '+00:00';");
  out.push('');
  out.push('CREATE DATABASE IF NOT EXISTS `winbuzz_admin` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;');
  out.push('USE `winbuzz_admin`;');
  out.push('');
  out.push(SCHEMA);
  out.push('');

  // users
  out.push(insertBlock('users', ['id', 'username', 'password', 'name', 'role', 'parent_id', 'phone', 'city', 'status',
    'credit_ref', 'balance', 'exposure', 'created_at', 'min_bet', 'max_bet', 'max_profit', 'match_odds_max',
    'bookmaker_max', 'fancy_max', 'share_match_odds', 'share_bookmaker', 'share_fancy', 'share_casino'],
  (state.users || []).map((u) => {
    const L = u.limits || {}; const S = u.share || {};
    return [int(u.id), q(u.username), q(u.password), q(u.name), q(u.role), u.parentId == null ? 'NULL' : int(u.parentId),
      q(u.phone || ''), q(u.city || ''), q(u.status || 'active'), dec(u.creditRef), dec(u.balance), dec(u.exposure),
      dt(u.createdAt || now), dec(L.minBet, 100), dec(L.maxBet, 50000), dec(L.maxProfit, 100000),
      dec(L.matchOddsMax, 50000), dec(L.bookmakerMax, 25000), dec(L.fancyMax, 25000),
      dec(S.matchOdds, 20), dec(S.bookmaker, 30), dec(S.fancy, 30), dec(S.casino, 20)];
  })));
  out.push(`ALTER TABLE \`users\` AUTO_INCREMENT = ${nextUser};`);
  out.push('');

  // events
  out.push(insertBlock('events', ['id', 'name', 'competition', 'sport_id', 'sport_name', 'open_date', 'inplay',
    'bet_allow', 'bm_active', 'fancy_active', 'source', 'created_at'],
  (state.events || []).map((e) => [int(e.id), q(e.name), q(e.competition || ''), int(e.sportId, 4), q(e.sportName || ''),
    dt(e.openDate), bool(e.inplay), bool(e.betAllow), bool(e.bmActive), bool(e.fancyActive), q(e.source || 'local'),
    dt(e.createdAt || e.openDate || now)])));
  out.push('');

  // bets
  out.push(insertBlock('bets', ['id', 'user_id', 'event_id', 'event_name', 'competition', 'sport_id', 'market', 'fancy_id',
    'fancy_name', 'runner', 'type', 'odds', 'stake', 'exposure', 'pl', 'status', 'created_at', 'settled_at',
    'deleted_at', 'deleted_by'],
  (state.bets || []).map((r) => [int(r.id), int(r.userId), int(r.eventId), q(r.eventName || ''), q(r.competition || ''),
    int(r.sportId, 4), q(r.market || 'Match Odds'), r.fancyId == null ? 'NULL' : q(r.fancyId),
    r.fancyName == null ? 'NULL' : q(r.fancyName), q(r.runner || ''), q(r.type || 'back'), dec(r.odds), dec(r.stake),
    dec(r.exposure), r.pl == null ? 'NULL' : dec(r.pl), q(r.status || 'matched'), dt(r.createdAt || now),
    dt(r.settledAt), dt(r.deletedAt), r.deletedBy ? q(r.deletedBy) : 'NULL'])));
  out.push(`ALTER TABLE \`bets\` AUTO_INCREMENT = ${nextBet};`);
  out.push('');

  // ledger_entries
  out.push(insertBlock('ledger_entries', ['id', 'user_id', 'type', 'description', 'credit', 'debit', 'ref', 'created_at'],
  (state.ledger || []).map((r) => [int(r.id), int(r.userId), q(r.type || 'adjustment'), q(r.description || ''),
    dec(r.credit), dec(r.debit), r.ref == null || r.ref === '' ? 'NULL' : q(r.ref), dt(r.createdAt || now)])));
  out.push(`ALTER TABLE \`ledger_entries\` AUTO_INCREMENT = ${nextLedger};`);
  out.push('');

  // transactions
  out.push(insertBlock('transactions', ['id', 'user_id', 'type', 'amount', 'method', 'ref', 'note', 'status', 'created_at',
    'processed_at', 'processed_by'],
  (state.transactions || []).map((r) => [int(r.id), int(r.userId), q(r.type || 'deposit'), dec(r.amount), q(r.method || 'UPI'),
    q(r.ref || ''), q(r.note || ''), q(r.status || 'pending'), dt(r.createdAt || now), dt(r.processedAt),
    r.processedBy ? q(r.processedBy) : 'NULL'])));
  out.push(`ALTER TABLE \`transactions\` AUTO_INCREMENT = ${nextTx};`);
  out.push('');

  // casino_games
  out.push(insertBlock('casino_games', ['id', 'name', 'provider', 'min_bet', 'max_bet', 'status', 'created_at'],
  (state.casinoGames || []).map((g) => [int(g.id), q(g.name), q(g.provider || ''), dec(g.minBet, 10), dec(g.maxBet, 5000),
    q(g.status || 'active'), dt(g.createdAt || now)])));
  out.push(`ALTER TABLE \`casino_games\` AUTO_INCREMENT = ${nextGame};`);
  out.push('');

  // casino_results
  out.push(insertBlock('casino_results', ['id', 'game_id', 'game', 'result', 'round_id', 'declared_by', 'declared_at'],
  (state.casinoResults || []).map((r) => [int(r.id), int(r.gameId), q(r.game), q(r.result), q(r.roundId || ''),
    q(r.declaredBy || 'admin'), dt(r.declaredAt || now)])));
  out.push(`ALTER TABLE \`casino_results\` AUTO_INCREMENT = ${nextResult};`);
  out.push('');

  // notices
  out.push(insertBlock('notices', ['id', 'text', 'active', 'created_at'],
  (state.notices || []).map((nt) => [int(nt.id), q(nt.text), bool(nt.active), dt(nt.createdAt || now)])));
  out.push(`ALTER TABLE \`notices\` AUTO_INCREMENT = ${nextNotice};`);
  out.push('');

  // settings
  out.push(insertBlock('settings', ['setting_key', 'setting_value'],
  Object.entries(state.settings || {}).map(([k, v]) => [q(k), q(JSON.stringify(v))])));
  out.push('');

  // favorites
  out.push(insertBlock('favorites', ['event_id', 'created_at'],
  (state.favorites || []).map((evId) => [int(evId), dt(now)])));
  out.push('');

  // event_settings
  out.push(insertBlock('event_settings', ['event_id', 'inplay', 'bet_allow', 'bm_active', 'fancy_active', 'updated_at'],
  Object.entries(state.eventState || {}).filter(([, st]) => st && typeof st === 'object').map(([evId, st]) => [
    int(evId),
    st.inplay == null ? 'NULL' : bool(st.inplay),
    st.betAllow == null ? 'NULL' : bool(st.betAllow),
    st.bmActive == null ? 'NULL' : bool(st.bmActive),
    st.fancyActive == null ? 'NULL' : bool(st.fancyActive),
    dt(now),
  ])));
  out.push('');

  // market_odds
  const oddsRows = [];
  for (const [evId, buckets] of Object.entries(state.odds || {})) {
    if (!buckets || typeof buckets !== 'object') continue;
    for (const [bucket, runners] of Object.entries(buckets)) {
      if (!runners || typeof runners !== 'object') continue;
      for (const [runnerKey, o] of Object.entries(runners)) {
        if (!o || typeof o !== 'object') continue;
        oddsRows.push([
          int(evId), q(bucket), q(runnerKey),
          o.back == null || o.back === '' ? 'NULL' : dec(o.back),
          o.lay == null || o.lay === '' ? 'NULL' : dec(o.lay),
          dt(now),
        ]);
      }
    }
  }
  out.push(insertBlock('market_odds', ['event_id', 'bucket', 'runner_key', 'back_odds', 'lay_odds', 'updated_at'], oddsRows));
  out.push('');

  // meta
  out.push(insertBlock('meta', ['meta_key', 'meta_value'], [
    [q('seeded_at'), q(state.seededAt || now)],
    [q('next_ids'), q(JSON.stringify(state.nextIds || {}))],
    [q('schema_version'), q('1')],
  ]));
  out.push('');
  out.push('SET FOREIGN_KEY_CHECKS = 1;');
  out.push('-- End of WinBuzz Admin SQL dump');
  out.push('');
  return out.join('\n');
}

module.exports = { buildMysqlDump, SCHEMA };
