// In-memory state + business logic for the WinBuzz-style admin panel.
// State is seeded on first boot and persisted to a real SQL database
// (SQLite via node:sqlite, normalised tables in admin/schema.sqlite.sql).
// Set ADMIN_DB_FILE to a path on a persistent disk (Railway volume) so the
// data survives redeploys and restarts.
const fs = require('fs');
const path = require('path');
const db = require('./db');

// Legacy JSON state file: imported once when the SQLite database is still empty.
const LEGACY_JSON_FILE = process.env.ADMIN_DATA_FILE || path.join(__dirname, 'data', 'state.json');
const D = 86400000;
const H = 3600000;
const M = 60000;

const SPORTS = {
  1: 'Football', 2: 'Tennis', 4: 'Cricket', 5: 'Cricket', 6: 'Cricket', 7: 'Horse Racing',
  20: 'Cricket', 29: 'Cricket', 31: 'Tennis', 109: 'Tennis', 111: 'Tennis',
  4339: 'Greyhound Racing', 6422: 'Tennis', 6423: 'Tennis', 7511: 'Tennis', 7522: 'Tennis',
  7524: 'Tennis', 998917: 'Esports', 99990: 'Binary', 99991: 'Sports Book', 99994: 'Kabaddi',
  2378961: 'Politics',
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const round2 = (n) => Math.round(Number(n) * 100) / 100;
const round0 = (n) => Math.round(Number(n));

function seedState() {
  const now = Date.now();
  const iso = (offset) => new Date(now + offset).toISOString();
  const rand = rng(26122026);
  const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];
  const between = (a, b) => a + (b - a) * rand();

  // ------------------------------------------------------------------ users
  const users = [
    { id: 1, username: 'admin', name: 'Admin', role: 'super', parentId: null, password: 'admin123', phone: '9000000001', city: 'New Delhi', status: 'active', creditRef: 0, balance: 500000, exposure: 0, createdAt: iso(-120 * D), limits: { minBet: 100, maxBet: 500000, maxProfit: 2000000, matchOddsMax: 500000, bookmakerMax: 500000, fancyMax: 200000 }, share: { matchOdds: 100, bookmaker: 100, fancy: 100, casino: 100 } },
    { id: 2, username: 'rohit99', name: 'Rohit Sharma', role: 'master', parentId: 1, password: 'demo123', phone: '9810012345', city: 'Mumbai', status: 'active', creditRef: 1000000, balance: 125000, exposure: 0, createdAt: iso(-75 * D), limits: { minBet: 100, maxBet: 200000, maxProfit: 500000, matchOddsMax: 200000, bookmakerMax: 200000, fancyMax: 100000 }, share: { matchOdds: 20, bookmaker: 30, fancy: 30, casino: 20 } },
    { id: 3, username: 'kiran77', name: 'Kiran Patel', role: 'master', parentId: 1, password: 'demo123', phone: '9825012346', city: 'Ahmedabad', status: 'active', creditRef: 800000, balance: 84000, exposure: 0, createdAt: iso(-60 * D), limits: { minBet: 100, maxBet: 200000, maxProfit: 500000, matchOddsMax: 200000, bookmakerMax: 200000, fancyMax: 100000 }, share: { matchOdds: 25, bookmaker: 25, fancy: 30, casino: 20 } },
    { id: 4, username: 'vikas01', name: 'Vikas Kumar', role: 'client', parentId: 2, password: 'demo123', phone: '9871100111', city: 'Jaipur', status: 'active', creditRef: 25000, balance: 0, exposure: 0, createdAt: iso(-40 * D), limits: { minBet: 100, maxBet: 50000, maxProfit: 100000, matchOddsMax: 50000, bookmakerMax: 25000, fancyMax: 25000 }, share: { matchOdds: 20, bookmaker: 30, fancy: 30, casino: 20 } },
    { id: 5, username: 'rahul23', name: 'Rahul Verma', role: 'client', parentId: 2, password: 'demo123', phone: '9871100222', city: 'Lucknow', status: 'active', creditRef: 15000, balance: 0, exposure: 0, createdAt: iso(-35 * D), limits: { minBet: 100, maxBet: 25000, maxProfit: 50000, matchOddsMax: 25000, bookmakerMax: 15000, fancyMax: 15000 }, share: { matchOdds: 20, bookmaker: 30, fancy: 30, casino: 20 } },
    { id: 6, username: 'suresh88', name: 'Suresh Yadav', role: 'client', parentId: 2, password: 'demo123', phone: '9871100333', city: 'Indore', status: 'active', creditRef: 30000, balance: 0, exposure: 0, createdAt: iso(-30 * D), limits: { minBet: 100, maxBet: 50000, maxProfit: 100000, matchOddsMax: 50000, bookmakerMax: 30000, fancyMax: 30000 }, share: { matchOdds: 20, bookmaker: 30, fancy: 30, casino: 20 } },
    { id: 7, username: 'deepak7', name: 'Deepak Singh', role: 'client', parentId: 3, password: 'demo123', phone: '9871100444', city: 'Surat', status: 'active', creditRef: 20000, balance: 0, exposure: 0, createdAt: iso(-28 * D), limits: { minBet: 100, maxBet: 30000, maxProfit: 60000, matchOddsMax: 30000, bookmakerMax: 20000, fancyMax: 20000 }, share: { matchOdds: 25, bookmaker: 25, fancy: 30, casino: 20 } },
    { id: 8, username: 'pooja12', name: 'Pooja Sharma', role: 'client', parentId: 3, password: 'demo123', phone: '9871100555', city: 'Pune', status: 'active', creditRef: 35000, balance: 0, exposure: 0, createdAt: iso(-25 * D), limits: { minBet: 100, maxBet: 50000, maxProfit: 100000, matchOddsMax: 50000, bookmakerMax: 35000, fancyMax: 30000 }, share: { matchOdds: 25, bookmaker: 25, fancy: 30, casino: 20 } },
    { id: 9, username: 'amit45', name: 'Amit Gupta', role: 'client', parentId: 3, password: 'demo123', phone: '9871100666', city: 'Kanpur', status: 'active', creditRef: 10000, balance: 0, exposure: 0, createdAt: iso(-20 * D), limits: { minBet: 100, maxBet: 15000, maxProfit: 30000, matchOddsMax: 15000, bookmakerMax: 10000, fancyMax: 10000 }, share: { matchOdds: 25, bookmaker: 25, fancy: 30, casino: 20 } },
    { id: 10, username: 'sandeep01', name: 'Sandeep Rao', role: 'master', parentId: 1, password: 'demo123', phone: '9820012347', city: 'Hyderabad', status: 'active', creditRef: 500000, balance: 45000, exposure: 0, createdAt: iso(-15 * D), limits: { minBet: 100, maxBet: 100000, maxProfit: 300000, matchOddsMax: 100000, bookmakerMax: 100000, fancyMax: 50000 }, share: { matchOdds: 20, bookmaker: 20, fancy: 25, casino: 20 } },
  ];

  // ----------------------------------------------------------- seed events
  // Fallback catalogue used if the live guest feed is unreachable or for demo
  // bets. Live events from api.d221exch.com always take priority on the board.
  const events = [
    { id: 900001, name: 'India v Sri Lanka', competition: 'International Twenty20 Match', sportId: 4, sportName: 'Cricket', openDate: iso(-1 * H), inplay: true, betAllow: true, bmActive: true, fancyActive: true, source: 'local' },
    { id: 900002, name: 'Australia v England', competition: 'The Ashes 2026', sportId: 4, sportName: 'Cricket', openDate: iso(4 * H), inplay: false, betAllow: true, bmActive: true, fancyActive: true, source: 'local' },
    { id: 900003, name: 'Man Utd v Nottm Forest', competition: 'English Premier League', sportId: 1, sportName: 'Football', openDate: iso(2 * H), inplay: true, betAllow: true, bmActive: true, fancyActive: false, source: 'local' },
    { id: 900004, name: 'Real Madrid v Barcelona', competition: 'La Liga', sportId: 1, sportName: 'Football', openDate: iso(26 * H), inplay: false, betAllow: true, bmActive: true, fancyActive: false, source: 'local' },
    { id: 900005, name: 'Daniil Medvedev v Lorenzo Musetti', competition: '6 Kings Slam Exhibition', sportId: 2, sportName: 'Tennis', openDate: iso(8 * H), inplay: false, betAllow: true, bmActive: true, fancyActive: false, source: 'local' },
    { id: 900006, name: 'Mumbai Indians v Chennai Super Kings', competition: 'Indian Premier League', sportId: 4, sportName: 'Cricket', openDate: iso(30 * H), inplay: false, betAllow: true, bmActive: true, fancyActive: true, source: 'local' },
  ];

  const pool = [
    { eventId: 900001, eventName: 'India v Sri Lanka', competition: 'International Twenty20 Match', sportId: 4, runners: ['India', 'Sri Lanka'], fancy: [{ id: 'f1', name: '6 Over Runs IND' }, { id: 'f2', name: 'Fall of 1st Wicket IND' }, { id: 'f3', name: 'Total Fours IND' }] },
    { eventId: 900002, eventName: 'Australia v England', competition: 'The Ashes 2026', sportId: 4, runners: ['Australia', 'England'], fancy: [{ id: 'f4', name: 'Total Sixes AUS' }, { id: 'f5', name: 'Fall of 1st Wicket ENG' }] },
    { eventId: 900003, eventName: 'Man Utd v Nottm Forest', competition: 'English Premier League', sportId: 1, runners: ['Man Utd', 'Nottm Forest'], fancy: [] },
    { eventId: 900004, eventName: 'Real Madrid v Barcelona', competition: 'La Liga', sportId: 1, runners: ['Real Madrid', 'Barcelona'], fancy: [] },
    { eventId: 900005, eventName: 'Daniil Medvedev v Lorenzo Musetti', competition: '6 Kings Slam Exhibition', sportId: 2, runners: ['Daniil Medvedev', 'Lorenzo Musetti'], fancy: [] },
    { eventId: 900006, eventName: 'Mumbai Indians v Chennai Super Kings', competition: 'Indian Premier League', sportId: 4, runners: ['Mumbai Indians', 'Chennai Super Kings'], fancy: [{ id: 'f6', name: 'Total Sixes MI' }, { id: 'f7', name: '20 Over Runs CSK' }] },
    { eventId: 36464112, eventName: 'Sydney Sixers v Brisbane Heat', competition: 'Twenty20 Big Bash', sportId: 4, runners: ['Sydney Sixers', 'Brisbane Heat'], fancy: [{ id: '3486092', name: '15 Over Runs BH (N)' }, { id: '900011', name: 'Total Fours BH' }] },
  ];

  // --------------------------------------------------------------- bets
  const bets = [];
  let betId = 5001;
  const stakes = [100, 500, 1000, 1500, 2000, 2500, 5000, 10000];
  const clientIds = [4, 5, 6, 7, 8, 9];

  function makeBet(userId, ev, marketKind, status) {
    const isFancy = marketKind === 'Fancy';
    const runner = isFancy ? pick(['Yes', 'No']) : pick(ev.runners);
    const type = pick(['back', 'lay']);
    let odds;
    if (marketKind === 'Match Odds') odds = round2(between(1.55, 2.6));
    else if (marketKind === 'Bookmaker') odds = round2(between(1.6, 2.3));
    else odds = round2(between(1.7, 2.2));
    const stake = pick(stakes);
    const createdAt = iso(-(between(40, 70) * H + rand() * 20 * H));
    const maxWin = round2(stake * (odds - 1));
    const exposure = status === 'matched' ? (type === 'back' ? stake : maxWin) : 0;
    let pl = null;
    let settledAt = null;
    if (status === 'settled') {
      pl = round2((rand() < 0.45 ? 1 : -1) * maxWin * between(0.25, 0.95));
      const settleTs = Math.min(new Date(createdAt).getTime() + between(2, 16) * H, now - 10 * M);
      settledAt = new Date(settleTs).toISOString();
    }
    const evMeta = ev.eventId ? ev : pool.find((p) => p.eventId === ev.id) || pool[0];
    const bet = {
      id: betId++,
      userId,
      eventId: ev.eventId || ev.id,
      eventName: ev.eventName || ev.name,
      competition: ev.competition,
      sportId: evMeta.sportId || 4,
      market: marketKind,
      runner,
      type,
      odds,
      stake,
      exposure,
      pl,
      status,
      createdAt,
      settledAt,
    };
    if (isFancy) {
      const f = ev.fancy && ev.fancy.length ? pick(ev.fancy) : null;
      bet.fancyId = f ? f.id : 'fx';
      bet.fancyName = f ? f.name : 'Fancy Market';
      bet.runner = runner; // Yes / No
    }
    return bet;
  }

  for (const uid of clientIds) {
    const count = 6 + Math.floor(rand() * 4);
    for (let i = 0; i < count; i++) {
      const ev = pick(pool);
      let marketKind = pick(['Match Odds', 'Match Odds', 'Bookmaker', 'Bookmaker', 'Fancy']);
      if (marketKind === 'Fancy' && (!ev.fancy || !ev.fancy.length)) marketKind = 'Match Odds';
      const sr = rand();
      const status = sr < 0.5 ? 'settled' : sr < 0.9 ? 'matched' : 'unmatched';
      bets.push(makeBet(uid, ev, marketKind, status));
    }
    // Guarantee at least one matched fancy bet per client that has fancy markets.
    const evWithFancy = pool.find((e) => e.fancy.length) || pool[0];
    bets.push(makeBet(uid, evWithFancy, 'Fancy', 'matched'));
  }
  bets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // --------------------------------------------- ledger + balances
  const ledger = [];
  let ledgerId = 1;
  function pushLedger(userId, type, description, credit, debit, createdAt, ref) {
    ledger.push({
      id: ledgerId++, userId, type, description,
      credit: round2(credit || 0), debit: round2(debit || 0), createdAt, ref: ref || null,
    });
  }

  const openingByUser = { 4: 120000, 5: 60000, 6: 150000, 7: 80000, 8: 100000, 9: 50000 };
  const historicalTx = [
    { id: 501, userId: 4, type: 'deposit', amount: 25000, method: 'UPI', ref: '435612908771', status: 'approved', createdAt: iso(-10 * D), processedAt: iso(-10 * D), note: 'PhonePe transfer' },
    { id: 502, userId: 7, type: 'deposit', amount: 20000, method: 'Bank', ref: 'NEFT0091123', status: 'approved', createdAt: iso(-8 * D), processedAt: iso(-8 * D), note: 'SBI IMPS' },
    { id: 503, userId: 8, type: 'withdraw', amount: 5000, method: 'UPI', ref: '435698771230', status: 'approved', createdAt: iso(-6 * D), processedAt: iso(-6 * D), note: 'GPay' },
  ];

  for (const uid of clientIds) {
    const open = openingByUser[uid];
    pushLedger(uid, 'opening', 'Opening Balance', open, 0, iso(-40 * D));
    if (uid === 4) pushLedger(uid, 'deposit', 'Deposit via UPI (Ref: 435612908771)', 25000, 0, iso(-10 * D), '435612908771');
    if (uid === 7) pushLedger(uid, 'deposit', 'Deposit via Bank (Ref: NEFT0091123)', 20000, 0, iso(-8 * D), 'NEFT0091123');
    if (uid === 8) pushLedger(uid, 'withdraw', 'Withdrawal via UPI (Ref: 435698771230)', 0, 5000, iso(-6 * D), '435698771230');
    const mine = bets.filter((b) => b.userId === uid).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    for (const b of mine) {
      if (b.status === 'unmatched') continue;
      const label = b.market === 'Fancy' ? `Fancy — ${b.fancyName}` : `${b.market} — ${b.runner}`;
      pushLedger(uid, 'bet', `Bet placed: ${b.eventName} / ${label} (${b.type === 'back' ? 'Back' : 'Lay'} @ ${b.odds})`, 0, b.stake, b.createdAt, `BET-${b.id}`);
      if (b.status === 'settled') {
        const payout = round2(b.stake + b.pl);
        pushLedger(uid, 'settlement', `Bet settled: ${b.eventName} / ${label} (${b.type === 'back' ? 'Back' : 'Lay'} @ ${b.odds}) P/L ${b.pl >= 0 ? '+' : ''}${b.pl}`, payout, 0, b.settledAt, `SETTLE-${b.id}`);
      }
    }
  }
  ledger.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt) || a.id - b.id);

  for (const uid of clientIds) {
    const u = users.find((x) => x.id === uid);
    const bal = ledger.filter((l) => l.userId === uid).reduce((s, l) => s + l.credit - l.debit, 0);
    u.balance = round2(Math.max(bal, 0));
  }

  const transactions = [
    ...historicalTx,
    { id: 601, userId: 4, type: 'deposit', amount: 25000, method: 'UPI', ref: '458899120034', status: 'pending', createdAt: iso(-2 * H), note: 'Paytm transfer' },
    { id: 602, userId: 8, type: 'deposit', amount: 15000, method: 'UPI', ref: '458899120091', status: 'pending', createdAt: iso(-5 * H), note: 'GPay transfer' },
    { id: 603, userId: 7, type: 'deposit', amount: 50000, method: 'Bank', ref: 'NEFT009128', status: 'pending', createdAt: iso(-9 * H), note: 'HDFC NEFT' },
    { id: 604, userId: 6, type: 'withdraw', amount: 5000, method: 'UPI', ref: '458899120101', status: 'pending', createdAt: iso(-1 * H), note: 'PhonePe withdrawal' },
    { id: 605, userId: 9, type: 'withdraw', amount: 2000, method: 'Bank', ref: 'IMPS009124', status: 'pending', createdAt: iso(-3 * H), note: 'IMPS transfer' },
    { id: 606, userId: 5, type: 'withdraw', amount: 8000, method: 'Bank', ref: 'IMPS009090', status: 'rejected', createdAt: iso(-2 * D), note: 'Insufficient balance' },
  ];
  transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // ------------------------------------------------------------- casino
  const casinoGames = [
    ['20-20 Teen Patti', 'Ezugi', 10, 5000], ['Dragon Tiger', 'Evolution', 10, 10000], ['Andar Bahar', 'Ezugi', 10, 5000],
    ['Roulette', 'Evolution', 50, 25000], ['Lucky 7', 'Smartsoft', 10, 5000], ['32 Cards', 'Asia Gaming', 10, 5000],
    ['Aviator', 'Spribe', 10, 10000], ['Baccarat', 'Evolution', 50, 50000], ['Sic Bo', 'Asia Gaming', 10, 5000],
    ['7 Up Down', 'Smartsoft', 10, 5000], ['Casino War', 'Ezugi', 10, 5000], ['Cricket Batting', 'Smartsoft', 10, 5000],
  ].map((g, i) => ({ id: 301 + i, name: g[0], provider: g[1], minBet: g[2], maxBet: g[3], status: 'active', createdAt: iso(-30 * D) }));

  const resultsPool = [
    ['20-20 Teen Patti', 'A'], ['Dragon Tiger', 'Dragon'], ['Andar Bahar', 'Andar'], ['Roulette', 'Red 19'],
    ['Lucky 7', '7'], ['32 Cards', 'B'], ['Aviator', '2.14x'], ['Baccarat', 'Player'], ['Sic Bo', 'Big'],
    ['7 Up Down', 'Down'], ['Dragon Tiger', 'Tiger'], ['20-20 Teen Patti', 'B'], ['Andar Bahar', 'Bahar'], ['Roulette', 'Black 26'],
  ];
  const casinoResults = [];
  for (let i = 0; i < 14; i++) {
    const [game, result] = resultsPool[i];
    casinoResults.push({ id: 801 + i, gameId: (casinoGames.find((g) => g.name === game) || casinoGames[0]).id, game, result, roundId: `R${(984120 + i * 37)}`, declaredAt: iso(-(i * 47 + 12) * M), declaredBy: 'admin' });
  }

  // -------------------------------------------------------------- notices
  const notices = [
    { id: 1, text: 'Welcome to WinBuzz Admin Panel — manage events, users, bets and settlements from one place.', active: true, createdAt: iso(-5 * D) },
    { id: 2, text: 'Match Odds & Bookmaker markets for all live cricket matches are now open.', active: true, createdAt: iso(-3 * D) },
    { id: 3, text: 'Withdrawal requests are processed daily between 10:00 AM and 10:00 PM IST.', active: false, createdAt: iso(-1 * D) },
  ];

  const settings = {
    siteName: 'WinBuzz',
    marquee: 'Welcome to WinBuzz — India\'s most trusted online cricket betting ID provider. Live cricket, football, tennis and casino markets 24x7.',
    whatsapp: 'https://whatsapp.com/channel/0029Va9JwvSATRSigk0gwa3Z',
    apkUrl: 'https://speedcdn.io/apk8/winbuzzorg-v8.apk',
    minBet: 100, maxBet: 500000, maxProfit: 2000000, maxMarketExposure: 5000000,
    maxFancyProfit: 500000, oddsLimit: 1.01, betDelay: 5,
    bettingEnabled: true, casinoEnabled: true, signupEnabled: true, demoEnabled: true, popupEnabled: true,
  };

  return {
    seededAt: new Date(now).toISOString(),
    users, events, bets, ledger, transactions, casinoGames, casinoResults, notices, settings,
    eventState: {}, odds: {}, favorites: [],
    nextIds: { user: 11, bet: betId, ledger: ledgerId, tx: 700, casinoResult: 880, notice: 4 },
  };
}

// ------------------------------------------------------------- persistence
function load() {
  // 1) SQLite database (persistent when ADMIN_DB_FILE is on a mounted volume).
  try {
    const fromDb = db.loadState();
    if (fromDb) return fromDb;
  } catch (err) {
    console.warn('[admin store] could not read SQLite state:', err.message);
  }
  // 2) One-time migration from a legacy JSON state file, if present.
  try {
    if (fs.existsSync(LEGACY_JSON_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LEGACY_JSON_FILE, 'utf8'));
      if (parsed && Array.isArray(parsed.users) && parsed.users.length) {
        db.saveState(parsed);
        console.log('[admin store] migrated legacy JSON state into SQLite');
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[admin store] could not import legacy JSON state:', err.message);
  }
  // 3) First boot: seed the demo data into SQLite.
  const fresh = seedState();
  try {
    db.saveState(fresh);
  } catch (err) {
    console.warn('[admin store] could not seed SQLite state:', err.message);
  }
  return fresh;
}

const state = load();
console.log(`[admin store] SQLite database: ${db.DB_FILE} (${db.stats().users} users, ${db.stats().bets} bets)`);

function save() {
  try {
    db.saveState(state);
  } catch (err) {
    console.warn('[admin store] SQLite save failed:', err.message);
  }
}

// ------------------------------------------------------------------ helpers
function getUser(id) {
  return state.users.find((u) => u.id === Number(id)) || null;
}
function getUserByUsername(username) {
  const q = String(username || '').trim().toLowerCase();
  return state.users.find((u) => u.username.toLowerCase() === q) || null;
}
function authenticate(username, password) {
  const u = getUserByUsername(username);
  if (!u || u.password !== String(password || '')) return null;
  if (u.status !== 'active') return { locked: true, user: u };
  return u;
}
function childrenOf(id) {
  return state.users.filter((u) => u.parentId === Number(id));
}
function descendantIds(id) {
  const out = [];
  const stack = childrenOf(id).map((u) => u.id);
  while (stack.length) {
    const cur = stack.shift();
    if (out.includes(cur)) continue;
    out.push(cur);
    childrenOf(cur).forEach((c) => stack.push(c.id));
  }
  return out;
}
function inScope(actor, userId) {
  if (!actor) return false;
  if (actor.id === Number(userId)) return true;
  if (actor.role === 'super') return true;
  return descendantIds(actor.id).includes(Number(userId));
}
function visibleUsers(actor) {
  if (actor.role === 'super') return [...state.users].sort((a, b) => a.id - b.id);
  return [actor, ...descendantIds(actor.id).map(getUser).filter(Boolean)];
}
function roleLabel(role) {
  return { super: 'Super Admin', master: 'Master', client: 'Client' }[role] || role;
}
function parentUsername(u) {
  const p = u.parentId ? getUser(u.parentId) : null;
  return p ? p.username : '—';
}

const ROLE_SHORT = { super: 'SU', master: 'MA', client: 'CL' };
function badgeClass(role) { return `${role}_badge`; }

// ------------------------------------------------------------- user stats
function userExposure(userId) {
  return round2(state.bets.filter((b) => b.userId === Number(userId) && b.status === 'matched').reduce((s, b) => s + (b.exposure || 0), 0));
}
function userPL(userId, fromMs, toMs) {
  return round2(state.bets
    .filter((b) => b.userId === Number(userId) && b.status === 'settled' && b.pl != null
      && (!fromMs || new Date(b.settledAt || b.createdAt).getTime() >= fromMs)
      && (!toMs || new Date(b.settledAt || b.createdAt).getTime() <= toMs))
    .reduce((s, b) => s + b.pl, 0));
}
function actorStats(actor) {
  const desc = descendantIds(actor.id);
  const descUsers = desc.map(getUser).filter(Boolean);
  const ownExposure = userExposure(actor.id);
  const ownPL = userPL(actor.id);
  const backendBalance = round2(descUsers.reduce((s, u) => s + u.balance, 0));
  const backendExpose = round2(descUsers.reduce((s, u) => s + userExposure(u.id), 0));
  const backendPL = round2(descUsers.reduce((s, u) => s + userPL(u.id), 0));
  return {
    ownExposure, ownPL, totalExposure: round2(ownExposure + backendExpose),
    backendBalance, backendExpose, backendPL,
    exposure: round2(ownExposure + backendExpose),
    pl: round2(actor.role === 'super' ? backendPL + ownPL : ownPL),
    totalBalance: round2((actor.balance || 0) + backendBalance),
    users: descUsers.length,
  };
}

// ----------------------------------------------------------- ledger / money
function addLedger(userId, entry) {
  const u = getUser(userId);
  if (!u) throw new Error('User not found');
  const credit = round2(entry.credit || 0);
  const debit = round2(entry.debit || 0);
  const row = {
    id: state.nextIds.ledger++,
    userId: u.id,
    type: entry.type || 'adjustment',
    description: entry.description || 'Adjustment',
    credit, debit,
    createdAt: entry.createdAt || new Date().toISOString(),
    ref: entry.ref || null,
  };
  state.ledger.push(row);
  u.balance = round2((u.balance || 0) + credit - debit);
  return row;
}

function recordTransaction({ userId, type, amount, method, ref, note, status = 'pending', createdAt }) {
  const u = getUser(userId);
  if (!u) throw new Error('User not found');
  const tx = {
    id: state.nextIds.tx++,
    userId: u.id, type, amount: round2(amount), method: method || 'UPI', ref: ref || '',
    note: note || '', status,
    createdAt: createdAt || new Date().toISOString(),
    processedAt: status === 'pending' ? null : new Date().toISOString(),
  };
  state.transactions.unshift(tx);
  return tx;
}

// Manual deposit/withdraw from the user actions (instant, reflected in ledger).
function manualAdjust({ userId, type, amount, method = 'UPI', ref = '', note = '', actor }) {
  const u = getUser(userId);
  if (!u) throw new Error('User not found');
  const amt = round2(amount);
  if (!(amt > 0)) throw new Error('Enter a valid amount');
  if (type === 'deposit') {
    addLedger(u.id, { type: 'deposit', description: `Deposit via ${method}${ref ? ` (Ref: ${ref})` : ''}`, credit: amt, ref });
  } else if (type === 'withdraw') {
    if (u.balance < amt) throw new Error(`Insufficient balance — ${u.username} has only ₹${u.balance.toFixed(2)}`);
    addLedger(u.id, { type: 'withdraw', description: `Withdrawal via ${method}${ref ? ` (Ref: ${ref})` : ''}`, debit: amt, ref });
  } else {
    throw new Error('Unknown adjustment type');
  }
  const tx = recordTransaction({ userId: u.id, type, amount: amt, method, ref, note, status: 'approved' });
  tx.processedBy = actor ? actor.username : 'system';
  save();
  return { user: u, tx };
}

function approveTransaction(txId, actor) {
  const tx = state.transactions.find((t) => t.id === Number(txId));
  if (!tx) throw new Error('Request not found');
  if (tx.status !== 'pending') throw new Error(`Request already ${tx.status}`);
  if (!inScope(actor, tx.userId)) throw new Error('Not allowed');
  const u = getUser(tx.userId);
  if (tx.type === 'deposit') {
    addLedger(u.id, { type: 'deposit', description: `Deposit via ${tx.method}${tx.ref ? ` (Ref: ${tx.ref})` : ''}`, credit: tx.amount, ref: tx.ref });
  } else if (tx.type === 'withdraw') {
    if (u.balance < tx.amount) throw new Error(`Insufficient balance — ${u.username} has only ₹${u.balance.toFixed(2)}`);
    addLedger(u.id, { type: 'withdraw', description: `Withdrawal via ${tx.method}${tx.ref ? ` (Ref: ${tx.ref})` : ''}`, debit: tx.amount, ref: tx.ref });
  }
  tx.status = 'approved';
  tx.processedAt = new Date().toISOString();
  tx.processedBy = actor.username;
  save();
  return tx;
}
function rejectTransaction(txId, actor) {
  const tx = state.transactions.find((t) => t.id === Number(txId));
  if (!tx) throw new Error('Request not found');
  if (tx.status !== 'pending') throw new Error(`Request already ${tx.status}`);
  if (!inScope(actor, tx.userId)) throw new Error('Not allowed');
  tx.status = 'rejected';
  tx.processedAt = new Date().toISOString();
  tx.processedBy = actor.username;
  save();
  return tx;
}

// -------------------------------------------------------------------- users
function createUser(actor, data) {
  const username = String(data.username || '').trim().toLowerCase();
  const name = String(data.name || '').trim();
  const role = String(data.role || 'client');
  const password = String(data.password || '');
  const parentId = Number(data.parentId || actor.id);
  if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new Error('Username must be 3-20 characters (a-z, 0-9, _)');
  if (getUserByUsername(username)) throw new Error('Username already exists');
  if (name.length < 2) throw new Error('Enter the full name');
  if (password.length < 4) throw new Error('Password must be at least 4 characters');
  if (!['master', 'client'].includes(role)) throw new Error('Invalid role');
  const parent = getUser(parentId);
  if (!parent) throw new Error('Parent user not found');
  if (!inScope(actor, parent.id)) throw new Error('Parent is outside your network');
  if (parent.role === 'client') throw new Error('A client cannot have child users');
  if (actor.role !== 'super' && role === 'master') throw new Error('Only Super Admin can create a Master');
  const u = {
    id: state.nextIds.user++,
    username, name, role, parentId: parent.id, password,
    phone: String(data.phone || '').trim(), city: String(data.city || '').trim(),
    status: 'active',
    creditRef: round2(data.creditRef || 0),
    balance: 0, exposure: 0,
    createdAt: new Date().toISOString(),
    limits: {
      minBet: Number(data.minBet) || 100,
      maxBet: Number(data.maxBet) || 50000,
      maxProfit: Number(data.maxProfit) || 100000,
      matchOddsMax: Number(data.matchOddsMax) || Number(data.maxBet) || 50000,
      bookmakerMax: Number(data.bookmakerMax) || Number(data.maxBet) || 25000,
      fancyMax: Number(data.fancyMax) || Number(data.maxBet) || 25000,
    },
    share: {
      matchOdds: data.matchOdds != null && data.matchOdds !== '' ? Number(data.matchOdds) : 20,
      bookmaker: data.bookmaker != null && data.bookmaker !== '' ? Number(data.bookmaker) : 30,
      fancy: data.fancy != null && data.fancy !== '' ? Number(data.fancy) : 30,
      casino: data.casino != null && data.casino !== '' ? Number(data.casino) : 20,
    },
  };
  state.users.push(u);
  const opening = round2(data.openingBalance || 0);
  if (opening > 0) addLedger(u.id, { type: 'opening', description: 'Opening Balance', credit: opening });
  save();
  return u;
}

function updateUser(actor, userId, data) {
  const u = getUser(userId);
  if (!u) throw new Error('User not found');
  if (!inScope(actor, u.id)) throw new Error('Not allowed');
  if (data.name != null && String(data.name).trim()) u.name = String(data.name).trim();
  if (data.phone != null) u.phone = String(data.phone).trim();
  if (data.city != null) u.city = String(data.city).trim();
  if (data.creditRef != null && data.creditRef !== '') u.creditRef = round2(data.creditRef);
  if (data.status && ['active', 'locked'].includes(data.status) && u.id !== actor.id) u.status = data.status;
  if (data.limits && typeof data.limits === 'object') {
    for (const k of ['minBet', 'maxBet', 'maxProfit', 'matchOddsMax', 'bookmakerMax', 'fancyMax']) {
      if (data.limits[k] != null && data.limits[k] !== '') u.limits[k] = round2(data.limits[k]);
    }
  }
  if (data.share && typeof data.share === 'object') {
    for (const k of ['matchOdds', 'bookmaker', 'fancy', 'casino']) {
      if (data.share[k] != null && data.share[k] !== '') u.share[k] = round2(data.share[k]);
    }
  }
  save();
  return u;
}

function setPassword(userId, newPassword) {
  const u = getUser(userId);
  if (!u) throw new Error('User not found');
  if (String(newPassword || '').length < 4) throw new Error('Password must be at least 4 characters');
  u.password = String(newPassword);
  save();
  return u;
}

// ------------------------------------------------------------------ events
function getEventState(eventId) {
  return state.eventState[String(eventId)] || {};
}
function setEventState(eventId, patch) {
  const key = String(eventId);
  const cur = state.eventState[key] || {};
  state.eventState[key] = { ...cur, ...patch };
  save();
  return state.eventState[key];
}
function toggleFavorite(eventId) {
  const key = Number(eventId);
  const idx = state.favorites.indexOf(key);
  if (idx >= 0) state.favorites.splice(idx, 1);
  else state.favorites.push(key);
  save();
  return idx < 0;
}
function isFavorite(eventId) {
  return state.favorites.includes(Number(eventId));
}

// -------------------------------------------------------------------- odds
function getOdds(eventId) {
  return state.odds[String(eventId)] || {};
}
function saveOdds(eventId, patch) {
  const key = String(eventId);
  const cur = state.odds[key] || {};
  const next = { ...cur, ...patch };
  for (const k of Object.keys(patch)) {
    if (patch[k] && typeof patch[k] === 'object' && !Array.isArray(patch[k]) && cur[k] && typeof cur[k] === 'object') {
      next[k] = { ...cur[k], ...patch[k] };
    }
  }
  state.odds[key] = next;
  save();
  return next;
}
function oddValue(eventId, bucket, key, fallback) {
  const o = state.odds[String(eventId)];
  const v = o && o[bucket] && o[bucket][key];
  return v != null && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : fallback;
}

// -------------------------------------------------------------------- bets
function getBet(id) {
  return state.bets.find((b) => b.id === Number(id)) || null;
}
function cancelBet(betId, actor) {
  const b = getBet(betId);
  if (!b) throw new Error('Bet not found');
  if (b.status !== 'unmatched') throw new Error('Only unmatched bets can be cancelled');
  if (!inScope(actor, b.userId)) throw new Error('Not allowed');
  b.status = 'deleted';
  b.deletedAt = new Date().toISOString();
  b.deletedBy = actor.username;
  save();
  return b;
}
function betsForEvent(eventId) {
  return state.bets.filter((b) => b.eventId === Number(eventId)).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
function fancyPosition(eventId, fancyId) {
  const all = state.bets.filter((b) => b.status !== 'deleted' && b.market === 'Fancy' && b.eventId === Number(eventId) && String(b.fancyId) === String(fancyId));
  const decorate = (b) => {
    const u = getUser(b.userId);
    const maxWin = round2(b.stake * (b.odds - 1));
    const isBack = b.type === 'back';
    // Does this bet win when the fancy outcome is "Yes"?
    const winsOnYes = (b.runner === 'Yes') === isBack;
    return {
      ...b, username: u ? u.username : `user#${b.userId}`, name: u ? u.name : '',
      win: isBack ? maxWin : b.stake,
      lose: isBack ? b.stake : maxWin,
      yesWin: winsOnYes ? (isBack ? maxWin : b.stake) : (isBack ? -b.stake : -maxWin),
      noWin: winsOnYes ? (isBack ? -b.stake : -maxWin) : (isBack ? maxWin : b.stake),
    };
  };
  const plusBets = all.filter((b) => (b.runner === 'No' && b.type === 'back') || (b.runner === 'Yes' && b.type === 'lay')).map(decorate);
  const minusBets = all.filter((b) => (b.runner === 'Yes' && b.type === 'back') || (b.runner === 'No' && b.type === 'lay')).map(decorate);
  const first = all[0] || null;
  return {
    eventId: Number(eventId), fancyId: String(fancyId),
    eventName: first ? first.eventName : `Event ${eventId}`,
    fancyName: first ? first.fancyName : `Fancy ${fancyId}`,
    plusBets, minusBets,
    plusTotals: {
      stake: round2(plusBets.reduce((s, b) => s + b.stake, 0)),
      win: round2(plusBets.reduce((s, b) => s + b.win, 0)),
      lose: round2(plusBets.reduce((s, b) => s + b.lose, 0)),
    },
    minusTotals: {
      stake: round2(minusBets.reduce((s, b) => s + b.stake, 0)),
      win: round2(minusBets.reduce((s, b) => s + b.win, 0)),
      lose: round2(minusBets.reduce((s, b) => s + b.lose, 0)),
    },
  };
}

// --------------------------------------------------------------- statement
function statement(userId, fromMs, toMs) {
  const rows = state.ledger
    .filter((l) => l.userId === Number(userId))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt) || a.id - b.id);
  let opening = 0;
  const out = [];
  for (const l of rows) {
    const t = new Date(l.createdAt).getTime();
    if (fromMs && t < fromMs) { opening += l.credit - l.debit; continue; }
    if (toMs && t > toMs) continue;
    out.push({ date: l.createdAt, description: l.description, credit: l.credit, debit: l.debit, type: l.type, ref: l.ref });
  }
  let running = round2(opening);
  let totalCredit = 0;
  let totalDebit = 0;
  for (const r of out) {
    running = round2(running + r.credit - r.debit);
    r.balance = running;
    totalCredit += r.credit;
    totalDebit += r.debit;
  }
  return { opening: round2(opening), openingAt: fromMs || null, rows: out, totalCredit: round2(totalCredit), totalDebit: round2(totalDebit), closing: round2(running) };
}

// -------------------------------------------------------------- profit/loss
function profitLoss(actor, { fromMs, toMs, userId }) {
  const scope = new Set(visibleUsers(actor).map((u) => u.id));
  const target = userId ? Number(userId) : null;
  const settled = state.bets.filter((b) => {
    if (b.status !== 'settled' || b.pl == null) return false;
    if (!scope.has(b.userId)) return false;
    if (target && b.userId !== target) return false;
    const t = new Date(b.settledAt || b.createdAt).getTime();
    if (fromMs && t < fromMs) return false;
    if (toMs && t > toMs) return false;
    return true;
  });
  const byUser = new Map();
  const byEvent = new Map();
  let turnover = 0;
  for (const b of settled) {
    turnover += b.stake;
    const u = getUser(b.userId);
    const entry = byUser.get(b.userId) || { userId: b.userId, username: u ? u.username : `#${b.userId}`, name: u ? u.name : '', bets: 0, turnover: 0, pl: 0 };
    entry.bets += 1; entry.turnover = round2(entry.turnover + b.stake); entry.pl = round2(entry.pl + b.pl);
    byUser.set(b.userId, entry);
    const eKey = `${b.eventId}|${b.market}`;
    const ee = byEvent.get(eKey) || { eventId: b.eventId, eventName: b.eventName, market: b.market, bets: 0, turnover: 0, pl: 0 };
    ee.bets += 1; ee.turnover = round2(ee.turnover + b.stake); ee.pl = round2(ee.pl + b.pl);
    byEvent.set(eKey, ee);
  }
  const users = [...byUser.values()].sort((a, b) => b.pl - a.pl);
  const events = [...byEvent.values()].sort((a, b) => Math.abs(b.pl) - Math.abs(a.pl));
  const totalPL = round2(users.reduce((s, u) => s + u.pl, 0));
  const plusTotal = round2(users.filter((u) => u.pl > 0).reduce((s, u) => s + u.pl, 0));
  const minusTotal = round2(users.filter((u) => u.pl < 0).reduce((s, u) => s + u.pl, 0));

  // Open exposure (matched, not yet settled) across the same scope.
  const open = new Map();
  for (const b of state.bets) {
    if (b.status !== 'matched') continue;
    if (!scope.has(b.userId)) continue;
    if (target && b.userId !== target) continue;
    const u = getUser(b.userId);
    const entry = open.get(b.userId) || { userId: b.userId, username: u ? u.username : `#${b.userId}`, name: u ? u.name : '', bets: 0, exposure: 0 };
    entry.bets += 1; entry.exposure = round2(entry.exposure + (b.exposure || 0));
    open.set(b.userId, entry);
  }
  return { settledCount: settled.length, turnover: round2(turnover), totalPL, plusTotal, minusTotal, users, events, open: [...open.values()].sort((a, b) => b.exposure - a.exposure) };
}

// -------------------------------------------------------------- casino etc.
function addCasinoResult(gameId, result, actor) {
  const g = state.casinoGames.find((x) => x.id === Number(gameId));
  if (!g) throw new Error('Game not found');
  const text = String(result || '').trim();
  if (!text) throw new Error('Enter the result');
  const row = {
    id: state.nextIds.casinoResult++, gameId: g.id, game: g.name, result: text,
    roundId: `R${Date.now().toString().slice(-6)}`, declaredAt: new Date().toISOString(), declaredBy: actor.username,
  };
  state.casinoResults.unshift(row);
  if (state.casinoResults.length > 100) state.casinoResults.length = 100;
  save();
  return row;
}
function toggleCasinoGame(gameId) {
  const g = state.casinoGames.find((x) => x.id === Number(gameId));
  if (!g) throw new Error('Game not found');
  g.status = g.status === 'active' ? 'inactive' : 'active';
  save();
  return g;
}
function addNotice(text) {
  const t = String(text || '').trim();
  if (!t) throw new Error('Notice text is required');
  const n = { id: state.nextIds.notice++, text: t, active: true, createdAt: new Date().toISOString() };
  state.notices.unshift(n);
  save();
  return n;
}
function toggleNotice(id) {
  const n = state.notices.find((x) => x.id === Number(id));
  if (!n) throw new Error('Notice not found');
  n.active = !n.active;
  save();
  return n;
}
function deleteNotice(id) {
  const i = state.notices.findIndex((x) => x.id === Number(id));
  if (i < 0) throw new Error('Notice not found');
  state.notices.splice(i, 1);
  save();
}
function updateSettings(data) {
  const s = state.settings;
  for (const k of ['siteName', 'marquee', 'whatsapp', 'apkUrl']) {
    if (data[k] != null) s[k] = String(data[k]).trim();
  }
  for (const k of ['minBet', 'maxBet', 'maxProfit', 'maxMarketExposure', 'maxFancyProfit', 'oddsLimit', 'betDelay']) {
    if (data[k] != null && data[k] !== '' && !Number.isNaN(Number(data[k]))) s[k] = Number(data[k]);
  }
  for (const k of ['bettingEnabled', 'casinoEnabled', 'signupEnabled', 'demoEnabled', 'popupEnabled']) {
    if (data[k] != null) s[k] = !!data[k];
  }
  save();
  return s;
}

module.exports = {
  state, save, SPORTS, ROLE_SHORT, badgeClass, roleLabel, parentUsername,
  getUser, getUserByUsername, authenticate, childrenOf, descendantIds, inScope, visibleUsers,
  userExposure, userPL, actorStats, addLedger, recordTransaction, manualAdjust,
  approveTransaction, rejectTransaction, createUser, updateUser, setPassword,
  getEventState, setEventState, toggleFavorite, isFavorite,
  getOdds, saveOdds, oddValue, getBet, cancelBet, betsForEvent, fancyPosition,
  statement, profitLoss, addCasinoResult, toggleCasinoGame,
  addNotice, toggleNotice, deleteNotice, updateSettings,
};
