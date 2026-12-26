// SQLite persistence for the WinBuzz admin panel.
// Uses Node's built-in `node:sqlite` (Node >= 22.13, no native build needed).
// All admin entities are stored in normalised tables (see schema.sqlite.sql);
// point ADMIN_DB_FILE at a Railway volume (e.g. /data/winbuzz_admin.sqlite)
// so the data survives redeploys and restarts.
const fs = require('fs');
const path = require('path');

let DatabaseSync;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch (err) {
  throw new Error('node:sqlite is required — run the admin panel on Node.js 22.13+ (current: ' + process.version + ')');
}

const DB_FILE = process.env.ADMIN_DB_FILE || path.join(__dirname, 'data', 'winbuzz_admin.sqlite');
const SCHEMA_FILE = path.join(__dirname, 'schema.sqlite.sql');

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new DatabaseSync(DB_FILE);
// DELETE journal mode works on every mounted volume (no shared-memory WAL files).
db.exec('PRAGMA journal_mode = DELETE;');
db.exec('PRAGMA foreign_keys = OFF;');
db.exec(fs.readFileSync(SCHEMA_FILE, 'utf8'));

const n = (v, d = 0) => (v == null || v === '' || Number.isNaN(Number(v)) ? d : Number(v));
const b = (v) => (v ? 1 : 0);
const s = (v, d = '') => (v == null ? d : String(v));
const nullIfEmpty = (v) => (v == null || v === '' ? null : String(v));

// --------------------------------------------------------------- load state
function loadState() {
  const users = db.prepare('SELECT * FROM users ORDER BY id').all();
  if (!users.length) return null;

  const events = db.prepare('SELECT * FROM events ORDER BY id').all().map((e) => ({
    id: e.id,
    name: e.name,
    competition: e.competition || '',
    sportId: e.sport_id,
    sportName: e.sport_name || '',
    openDate: e.open_date,
    inplay: !!e.inplay,
    betAllow: !!e.bet_allow,
    bmActive: !!e.bm_active,
    fancyActive: !!e.fancy_active,
    source: e.source || 'local',
  }));

  const bets = db.prepare('SELECT * FROM bets ORDER BY id DESC').all().map((r) => {
    const bet = {
      id: r.id,
      userId: r.user_id,
      eventId: r.event_id,
      eventName: r.event_name || '',
      competition: r.competition || '',
      sportId: r.sport_id,
      market: r.market,
      runner: r.runner,
      type: r.type,
      odds: r.odds,
      stake: r.stake,
      exposure: r.exposure,
      pl: r.pl == null ? null : r.pl,
      status: r.status,
      createdAt: r.created_at,
    };
    if (r.settled_at) bet.settledAt = r.settled_at;
    if (r.fancy_id != null) bet.fancyId = r.fancy_id;
    if (r.fancy_name != null) bet.fancyName = r.fancy_name;
    if (r.deleted_at) bet.deletedAt = r.deleted_at;
    if (r.deleted_by) bet.deletedBy = r.deleted_by;
    return bet;
  });

  const ledger = db.prepare('SELECT * FROM ledger_entries ORDER BY id').all().map((r) => ({
    id: r.id,
    userId: r.user_id,
    type: r.type,
    description: r.description || '',
    credit: r.credit,
    debit: r.debit,
    ref: r.ref == null || r.ref === '' ? null : r.ref,
    createdAt: r.created_at,
  }));

  const transactions = db.prepare('SELECT * FROM transactions ORDER BY id').all().map((r) => {
    const tx = {
      id: r.id,
      userId: r.user_id,
      type: r.type,
      amount: r.amount,
      method: r.method || 'UPI',
      ref: r.ref || '',
      note: r.note || '',
      status: r.status,
      createdAt: r.created_at,
    };
    if (r.processed_at) tx.processedAt = r.processed_at;
    if (r.processed_by) tx.processedBy = r.processed_by;
    return tx;
  });

  const casinoGames = db.prepare('SELECT * FROM casino_games ORDER BY id').all().map((r) => ({
    id: r.id,
    name: r.name,
    provider: r.provider || '',
    minBet: r.min_bet,
    maxBet: r.max_bet,
    status: r.status,
    createdAt: r.created_at,
  }));

  const casinoResults = db.prepare('SELECT * FROM casino_results ORDER BY id DESC').all().map((r) => ({
    id: r.id,
    gameId: r.game_id,
    game: r.game,
    result: r.result,
    roundId: r.round_id || '',
    declaredAt: r.declared_at,
    declaredBy: r.declared_by || 'admin',
  }));

  const notices = db.prepare('SELECT * FROM notices ORDER BY id DESC').all().map((r) => ({
    id: r.id,
    text: r.text,
    active: !!r.active,
    createdAt: r.created_at,
  }));

  const settings = {};
  for (const row of db.prepare('SELECT * FROM settings').all()) {
    try { settings[row.setting_key] = JSON.parse(row.setting_value); }
    catch (err) { settings[row.setting_key] = row.setting_value; }
  }

  const favorites = db.prepare('SELECT event_id FROM favorites ORDER BY event_id').all().map((r) => r.event_id);

  const eventState = {};
  for (const row of db.prepare('SELECT * FROM event_settings').all()) {
    const st = {};
    if (row.inplay != null) st.inplay = !!row.inplay;
    if (row.bet_allow != null) st.betAllow = !!row.bet_allow;
    if (row.bm_active != null) st.bmActive = !!row.bm_active;
    if (row.fancy_active != null) st.fancyActive = !!row.fancy_active;
    eventState[String(row.event_id)] = st;
  }

  const odds = {};
  for (const row of db.prepare('SELECT * FROM market_odds ORDER BY event_id, bucket, runner_key').all()) {
    const evKey = String(row.event_id);
    if (!odds[evKey]) odds[evKey] = {};
    if (!odds[evKey][row.bucket]) odds[evKey][row.bucket] = {};
    odds[evKey][row.bucket][row.runner_key] = {
      back: row.back_odds == null ? null : row.back_odds,
      lay: row.lay_odds == null ? null : row.lay_odds,
    };
  }

  const meta = {};
  for (const row of db.prepare('SELECT * FROM meta').all()) meta[row.meta_key] = row.meta_value;
  let nextIds = null;
  try { nextIds = meta.next_ids ? JSON.parse(meta.next_ids) : null; } catch (err) { nextIds = null; }

  return {
    seededAt: meta.seeded_at || new Date().toISOString(),
    users: users.map((u) => ({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      parentId: u.parent_id == null ? null : u.parent_id,
      password: u.password,
      phone: u.phone || '',
      city: u.city || '',
      status: u.status,
      creditRef: u.credit_ref,
      balance: u.balance,
      exposure: u.exposure,
      createdAt: u.created_at,
      limits: {
        minBet: u.min_bet,
        maxBet: u.max_bet,
        maxProfit: u.max_profit,
        matchOddsMax: u.match_odds_max,
        bookmakerMax: u.bookmaker_max,
        fancyMax: u.fancy_max,
      },
      share: {
        matchOdds: u.share_match_odds,
        bookmaker: u.share_bookmaker,
        fancy: u.share_fancy,
        casino: u.share_casino,
      },
    })),
    events,
    bets,
    ledger,
    transactions,
    casinoGames,
    casinoResults,
    notices,
    settings,
    eventState,
    odds,
    favorites,
    nextIds: nextIds || deriveNextIds({ users, bets, ledger, transactions, casinoResults, notices }),
  };
}

function deriveNextIds({ users, bets, ledger, transactions, casinoResults, notices }) {
  const max = (rows) => rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0);
  return {
    user: max(users) + 1,
    bet: max(bets) + 1,
    ledger: max(ledger) + 1,
    tx: max(transactions) + 1,
    casinoResult: max(casinoResults) + 1,
    notice: max(notices) + 1,
  };
}

// --------------------------------------------------------------- save state
const stmts = {
  user: db.prepare(`INSERT INTO users (id, username, password, name, role, parent_id, phone, city, status,
    credit_ref, balance, exposure, created_at, min_bet, max_bet, max_profit, match_odds_max, bookmaker_max, fancy_max,
    share_match_odds, share_bookmaker, share_fancy, share_casino) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`),
  event: db.prepare(`INSERT INTO events (id, name, competition, sport_id, sport_name, open_date, inplay, bet_allow,
    bm_active, fancy_active, source, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`),
  bet: db.prepare(`INSERT INTO bets (id, user_id, event_id, event_name, competition, sport_id, market, fancy_id,
    fancy_name, runner, type, odds, stake, exposure, pl, status, created_at, settled_at, deleted_at, deleted_by)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`),
  ledger: db.prepare(`INSERT INTO ledger_entries (id, user_id, type, description, credit, debit, ref, created_at)
    VALUES (?,?,?,?,?,?,?,?)`),
  tx: db.prepare(`INSERT INTO transactions (id, user_id, type, amount, method, ref, note, status, created_at,
    processed_at, processed_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)`),
  game: db.prepare(`INSERT INTO casino_games (id, name, provider, min_bet, max_bet, status, created_at)
    VALUES (?,?,?,?,?,?,?)`),
  result: db.prepare(`INSERT INTO casino_results (id, game_id, game, result, round_id, declared_by, declared_at)
    VALUES (?,?,?,?,?,?,?)`),
  notice: db.prepare(`INSERT INTO notices (id, text, active, created_at) VALUES (?,?,?,?)`),
  setting: db.prepare('INSERT INTO settings (setting_key, setting_value) VALUES (?,?)'),
  favorite: db.prepare('INSERT INTO favorites (event_id, created_at) VALUES (?,?)'),
  eventSetting: db.prepare(`INSERT INTO event_settings (event_id, inplay, bet_allow, bm_active, fancy_active, updated_at)
    VALUES (?,?,?,?,?,?)`),
  odd: db.prepare(`INSERT INTO market_odds (event_id, bucket, runner_key, back_odds, lay_odds, updated_at)
    VALUES (?,?,?,?,?,?)`),
  meta: db.prepare('INSERT INTO meta (meta_key, meta_value) VALUES (?,?)'),
};

const TABLES = [
  'users', 'events', 'bets', 'ledger_entries', 'transactions', 'casino_games', 'casino_results',
  'notices', 'settings', 'favorites', 'event_settings', 'market_odds', 'meta',
];

function saveState(state) {
  const now = new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const t of TABLES) db.exec(`DELETE FROM ${t}`);

    for (const u of state.users || []) {
      const L = u.limits || {};
      const S = u.share || {};
      stmts.user.run(
        u.id, s(u.username), s(u.password), s(u.name), s(u.role, 'client'),
        u.parentId == null ? null : u.parentId, s(u.phone), s(u.city), s(u.status, 'active'),
        n(u.creditRef), n(u.balance), n(u.exposure), s(u.createdAt, now),
        n(L.minBet, 100), n(L.maxBet, 50000), n(L.maxProfit, 100000),
        n(L.matchOddsMax, 50000), n(L.bookmakerMax, 25000), n(L.fancyMax, 25000),
        n(S.matchOdds, 20), n(S.bookmaker, 30), n(S.fancy, 30), n(S.casino, 20),
      );
    }

    for (const e of state.events || []) {
      stmts.event.run(
        e.id, s(e.name), s(e.competition), n(e.sportId, 4), s(e.sportName), e.openDate || null,
        b(e.inplay), b(e.betAllow), b(e.bmActive), b(e.fancyActive), s(e.source, 'local'), e.createdAt || e.openDate || now,
      );
    }

    for (const r of state.bets || []) {
      stmts.bet.run(
        r.id, r.userId, r.eventId, s(r.eventName), s(r.competition), n(r.sportId, 4), s(r.market, 'Match Odds'),
        r.fancyId == null ? null : String(r.fancyId), r.fancyName == null ? null : String(r.fancyName),
        s(r.runner), s(r.type, 'back'), n(r.odds), n(r.stake), n(r.exposure),
        r.pl == null ? null : n(r.pl), s(r.status, 'matched'), s(r.createdAt, now),
        r.settledAt || null, r.deletedAt || null, r.deletedBy || null,
      );
    }

    for (const r of state.ledger || []) {
      stmts.ledger.run(r.id, r.userId, s(r.type, 'adjustment'), s(r.description), n(r.credit), n(r.debit), r.ref == null || r.ref === '' ? null : String(r.ref), s(r.createdAt, now));
    }

    for (const r of state.transactions || []) {
      stmts.tx.run(
        r.id, r.userId, s(r.type, 'deposit'), n(r.amount), s(r.method, 'UPI'), s(r.ref), s(r.note),
        s(r.status, 'pending'), s(r.createdAt, now), r.processedAt || null, r.processedBy || null,
      );
    }

    for (const g of state.casinoGames || []) {
      stmts.game.run(g.id, s(g.name), s(g.provider), n(g.minBet, 10), n(g.maxBet, 5000), s(g.status, 'active'), s(g.createdAt, now));
    }

    for (const r of state.casinoResults || []) {
      stmts.result.run(r.id, r.gameId, s(r.game), s(r.result), s(r.roundId), s(r.declaredBy, 'admin'), s(r.declaredAt, now));
    }

    for (const nt of state.notices || []) {
      stmts.notice.run(nt.id, s(nt.text), b(nt.active), s(nt.createdAt, now));
    }

    for (const [k, v] of Object.entries(state.settings || {})) {
      stmts.setting.run(k, JSON.stringify(v));
    }

    for (const evId of state.favorites || []) {
      stmts.favorite.run(Number(evId), now);
    }

    for (const [evId, st] of Object.entries(state.eventState || {})) {
      if (!st || typeof st !== 'object') continue;
      stmts.eventSetting.run(
        Number(evId),
        st.inplay == null ? null : b(st.inplay),
        st.betAllow == null ? null : b(st.betAllow),
        st.bmActive == null ? null : b(st.bmActive),
        st.fancyActive == null ? null : b(st.fancyActive),
        now,
      );
    }

    for (const [evId, buckets] of Object.entries(state.odds || {})) {
      if (!buckets || typeof buckets !== 'object') continue;
      for (const [bucket, runners] of Object.entries(buckets)) {
        if (!runners || typeof runners !== 'object') continue;
        for (const [runnerKey, o] of Object.entries(runners)) {
          if (!o || typeof o !== 'object') continue;
          stmts.odd.run(
            Number(evId), String(bucket), String(runnerKey),
            o.back == null || o.back === '' ? null : n(o.back), o.lay == null || o.lay === '' ? null : n(o.lay), now,
          );
        }
      }
    }

    stmts.meta.run('seeded_at', s(state.seededAt, now));
    stmts.meta.run('next_ids', JSON.stringify(state.nextIds || {}));
    stmts.meta.run('schema_version', '1');
    db.exec('COMMIT');
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch (e) { /* ignore */ }
    throw err;
  }
}

function stats() {
  const count = (t) => db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c;
  return {
    file: DB_FILE,
    users: count('users'),
    bets: count('bets'),
    ledger: count('ledger_entries'),
    transactions: count('transactions'),
    notices: count('notices'),
    casinoResults: count('casino_results'),
  };
}

module.exports = { db, DB_FILE, loadState, saveState, stats };
