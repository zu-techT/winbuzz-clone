// WinBuzz Admin Panel — Express router mounted at /admin.
// Mirrors the real admin.winbuzz.biz login (Laravel-style session + CSRF form)
// and ships a working, self-contained back office on top of the mirrored CSS.
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const store = require('./store');
const ui = require('./ui');
const views = require('./views');
const views2 = require('./views2');
const sqldump = require('./sqldump');

const router = express.Router();
const SESSION_COOKIE = 'v9_session';
const SESSION_TTL = 12 * 60 * 60 * 1000;
const sessions = new Map();
const loginTokens = new Map(); // csrf token -> issuedAt (pre-auth login forms)

router.use(express.urlencoded({ extended: false, limit: '1mb' }));
router.use(express.json({ limit: '1mb' }));
router.use('/static', express.static(path.join(__dirname, '..', 'public', 'admin'), { maxAge: '1h', fallthrough: true }));

function rand(n = 24) { return crypto.randomBytes(n).toString('hex'); }
function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx < 0) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) { try { out[k] = decodeURIComponent(v); } catch (e) { out[k] = v; } }
  });
  return out;
}
function setCookie(res, name, value, { httpOnly = false, maxAge } = {}) {
  let c = `${name}=${encodeURIComponent(value)}; Path=/; SameSite=Lax`;
  if (httpOnly) c += '; HttpOnly';
  if (maxAge != null) c += `; Max-Age=${Math.floor(maxAge / 1000)}`;
  res.append('Set-Cookie', c);
}
function getSession(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  const sess = sessions.get(token);
  if (!sess) return null;
  if (sess.expiresAt < Date.now()) { sessions.delete(token); return null; }
  return { ...sess, token };
}
function currentActor(req) {
  const sess = getSession(req);
  if (!sess) return null;
  const u = store.getUser(sess.userId);
  if (!u || u.status !== 'active') { sessions.delete(sess.token); return null; }
  return u;
}
function requireAuth(req, res, next) {
  const sess = getSession(req);
  const actor = currentActor(req);
  if (!actor) {
    if (req.method === 'GET' && !req.path.startsWith('/api/')) return res.redirect('/admin/login');
    return res.status(401).json({ ok: false, message: 'Not authenticated. Please refresh and sign in again.' });
  }
  req.actor = actor;
  req.session = sess;
  req.csrf = sess.csrf;
  next();
}
function validCsrf(req) {
  const sent = req.headers['x-csrf-token'] || (req.body && req.body._token) || '';
  return !!sent && sent === req.csrf;
}
function api(handler) {
  return async (req, res) => {
    try {
      if (req.method !== 'GET' && !validCsrf(req)) {
        return res.status(419).json({ ok: false, message: 'Session expired — refresh the page and try again.' });
      }
      const out = await handler(req, res);
      if (out !== undefined && !res.headersSent) res.json({ ok: true, ...out });
    } catch (err) {
      if (!res.headersSent) res.status(400).json({ ok: false, message: err && err.message ? err.message : 'Request failed' });
    }
  };
}
function assertScope(actor, userId) {
  if (!store.inScope(actor, userId)) throw new Error('You do not have access to this user');
}

// ------------------------------------------------------------------ login
function issueLoginToken() {
  const now = Date.now();
  for (const [k, ts] of loginTokens) if (now - ts > 2 * 60 * 60 * 1000) loginTokens.delete(k);
  const token = rand(20);
  loginTokens.set(token, now);
  return token;
}

router.get('/login', (req, res) => {
  if (currentActor(req)) return res.redirect('/admin/dashboard');
  const csrf = issueLoginToken();
  res.set('Cache-Control', 'no-store');
  res.send(ui.loginPage({ csrf }));
});

router.post('/login', (req, res) => {
  const { _token: token, username, password } = req.body || {};
  const issued = loginTokens.get(token);
  if (!issued || Date.now() - issued > 2 * 60 * 60 * 1000) {
    return res.status(419).send(ui.loginPage({ csrf: issueLoginToken(), error: 'Your session expired. Please try again.', username }));
  }
  loginTokens.delete(token);
  const auth = store.authenticate(username, password);
  if (!auth || auth.locked) {
    const error = auth && auth.locked
      ? 'This account is locked. Please contact the super admin.'
      : 'These credentials do not match our records.';
    res.set('Cache-Control', 'no-store');
    return res.status(422).send(ui.loginPage({ csrf: issueLoginToken(), error, username }));
  }
  const sessToken = rand(24);
  sessions.set(sessToken, { userId: auth.id, csrf: rand(16), createdAt: Date.now(), expiresAt: Date.now() + SESSION_TTL });
  setCookie(res, SESSION_COOKIE, sessToken, { httpOnly: true, maxAge: SESSION_TTL });
  res.redirect('/admin/dashboard');
});

router.get('/logout', (req, res) => {
  const sess = getSession(req);
  if (sess) sessions.delete(sess.token);
  setCookie(res, SESSION_COOKIE, '', { httpOnly: true, maxAge: 0 });
  res.redirect('/admin/login');
});

router.get('/', (req, res) => {
  if (currentActor(req)) return res.redirect('/admin/dashboard');
  res.redirect('/admin/login');
});

// -------------------------------------------------------------- protected
router.use(requireAuth);

router.get('/dashboard', async (req, res, next) => {
  try {
    res.send(await views.dashboardPage({ actor: req.actor, csrf: req.csrf, query: req.query, state: store.state }));
  } catch (err) { next(err); }
});

router.get('/event/:id', async (req, res, next) => {
  try {
    const html = await views.eventDetailPage({ actor: req.actor, csrf: req.csrf, eventId: req.params.id, state: store.state });
    if (!html) return res.redirect(ui.withMsg('/admin/dashboard', 'Event not found in the live feed or local catalogue.', 'red'));
    res.send(html);
  } catch (err) { next(err); }
});

router.get('/users', (req, res) => {
  res.send(views2.usersPage({ actor: req.actor, csrf: req.csrf, query: req.query, state: store.state }));
});

router.get('/users/new', (req, res) => {
  res.send(views2.userNewPage({ actor: req.actor, csrf: req.csrf, query: req.query, state: store.state }));
});

router.get('/user/:id', (req, res) => {
  const user = store.getUser(req.params.id);
  if (!user || !store.inScope(req.actor, user.id)) return res.redirect(ui.withMsg('/admin/users', 'User not found in your network.', 'red'));
  res.send(views2.userSettingsPage({ actor: req.actor, csrf: req.csrf, user, state: store.state }));
});

router.get('/statement', (req, res) => {
  res.send(views2.statementPage({ actor: req.actor, csrf: req.csrf, query: req.query, state: store.state }));
});

router.get('/profit-loss', (req, res) => {
  res.send(views2.profitLossPage({ actor: req.actor, csrf: req.csrf, query: req.query, state: store.state }));
});

router.get('/bets', (req, res) => {
  res.send(views2.betsPage({ actor: req.actor, csrf: req.csrf, query: req.query, state: store.state }));
});

router.get('/casino', (req, res) => {
  res.send(views2.casinoPage({ actor: req.actor, csrf: req.csrf, query: req.query, state: store.state }));
});

router.get('/transactions', (req, res) => {
  res.send(views2.transactionsPage({ actor: req.actor, csrf: req.csrf, query: req.query, state: store.state }));
});

router.get('/notices', (req, res) => {
  res.send(views2.noticesPage({ actor: req.actor, csrf: req.csrf, state: store.state }));
});

router.get('/settings', (req, res) => {
  res.send(views2.settingsPage({ actor: req.actor, csrf: req.csrf, state: store.state }));
});

router.get('/password', (req, res) => {
  res.send(views2.passwordPage({ actor: req.actor, csrf: req.csrf, state: store.state }));
});

// -------------------------------------------------------------------- API
router.post('/api/logout', (req, res) => {
  if (req.session) sessions.delete(req.session.token);
  setCookie(res, SESSION_COOKIE, '', { httpOnly: true, maxAge: 0 });
  res.json({ ok: true, redirect: '/admin/login', message: 'Signed out' });
});

router.post('/api/favorite/:id', api((req) => {
  const fav = store.toggleFavorite(req.params.id);
  return { message: fav ? 'Added to favourites' : 'Removed from favourites' };
}));

router.post('/api/event/:id/toggle', api((req) => {
  const allowed = { inplay: 'In-Play', betAllow: 'Bet Allow', bmActive: 'Bookmaker', fancyActive: 'Fancy' };
  const field = String((req.body || {}).field || '');
  if (!allowed[field]) throw new Error('Unknown event switch');
  const val = !!(req.body || {}).value;
  store.setEventState(req.params.id, { [field]: val });
  return { message: `${allowed[field]} ${val ? 'enabled' : 'disabled'}` };
}));

router.post('/api/event/:id/odds', api((req) => {
  const body = req.body || {};
  const bucket = String(body.bucket || 'match');
  if (bucket !== 'match' && !/^bm:[\w-]+$/.test(bucket)) throw new Error('Invalid market');
  const odds = {};
  for (const [key, rawVal] of Object.entries(body)) {
    const m = /^odd_(.+)_(back|lay)$/.exec(key);
    if (!m) continue;
    const val = Number(rawVal);
    if (!Number.isFinite(val) || val < 1.01) throw new Error(`Odds must be at least 1.01 (${key})`);
    if (!odds[m[1]]) odds[m[1]] = {};
    odds[m[1]][m[2]] = Math.round(val * 100) / 100;
  }
  if (!Object.keys(odds).length) throw new Error('No odds submitted');
  store.saveOdds(req.params.id, { [bucket]: odds });
  return { message: 'Odds updated' };
}));

router.post('/api/event/:id/fancy/:fancyId', api((req) => {
  const back = Number((req.body || {}).back);
  const lay = Number((req.body || {}).lay);
  if (!Number.isFinite(back) || back < 1.01 || !Number.isFinite(lay) || lay < 1.01) throw new Error('Fancy odds must be at least 1.01');
  store.saveOdds(req.params.id, { fancy: { [String(req.params.fancyId)]: { back: Math.round(back * 100) / 100, lay: Math.round(lay * 100) / 100 } } });
  return { message: 'Fancy odds updated' };
}));

// Download a fresh MySQL / MariaDB schema + data dump generated from the live state.
router.get('/api/export-sql', (req, res) => {
  const dump = sqldump.buildMysqlDump(store.state);
  res.set('Cache-Control', 'no-store');
  res.set('Content-Type', 'application/sql; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="winbuzz_admin.sql"');
  res.send(dump);
});

router.get('/api/fancy-position', api((req) => {
  const eventId = Number(req.query.event) || 0;
  const fancyId = String(req.query.fancy || '');
  if (!eventId || !fancyId) throw new Error('Missing fancy market reference');
  const pos = store.fancyPosition(eventId, fancyId);
  return { html: views.fancyPositionHtml(pos) };
}));

router.post('/api/users', api((req) => {
  const u = store.createUser(req.actor, req.body || {});
  return { message: `User ${u.username} created successfully.`, redirect: '/admin/users' };
}));

router.post('/api/users/:id/settings', api((req) => {
  const id = Number(req.params.id);
  assertScope(req.actor, id);
  const b = req.body || {};
  const u = store.updateUser(req.actor, id, {
    name: b.name, phone: b.phone, city: b.city, creditRef: b.creditRef, status: b.status,
    limits: { minBet: b.minBet, maxBet: b.maxBet, maxProfit: b.maxProfit, matchOddsMax: b.matchOddsMax, bookmakerMax: b.bookmakerMax, fancyMax: b.fancyMax },
    share: { matchOdds: b.matchOdds, bookmaker: b.bookmaker, fancy: b.fancy, casino: b.casino },
  });
  return { message: `Settings saved for ${u.username}` };
}));

router.post('/api/users/:id/password', api((req) => {
  const id = Number(req.params.id);
  assertScope(req.actor, id);
  const u = store.setPassword(id, (req.body || {}).password);
  return { message: `Password updated for ${u.username}` };
}));

function adjustmentHandler(type) {
  return api((req) => {
    const id = Number(req.params.id);
    assertScope(req.actor, id);
    const b = req.body || {};
    const { user, tx } = store.manualAdjust({ userId: id, type, amount: Number(b.amount), method: b.method || 'UPI', ref: b.ref || '', note: b.note || '', actor: req.actor });
    return { message: `${type === 'deposit' ? 'Deposit' : 'Withdrawal'} of ₹${Number(tx.amount).toFixed(2)} ${type === 'deposit' ? 'added to' : 'deducted from'} ${user.username}`, txId: tx.id };
  });
}
router.post('/api/users/:id/deposit', adjustmentHandler('deposit'));
router.post('/api/users/:id/withdraw', adjustmentHandler('withdraw'));

router.post('/api/bets/:id/cancel', api((req) => {
  const b = store.cancelBet(Number(req.params.id), req.actor);
  return { message: `Unmatched bet #${b.id} cancelled` };
}));

router.post('/api/transactions/:id/approve', api((req) => {
  const tx = store.approveTransaction(Number(req.params.id), req.actor);
  const u = store.getUser(tx.userId);
  return { message: `${tx.type === 'deposit' ? 'Deposit' : 'Withdrawal'} #${tx.id} approved for ${u ? u.username : 'user'}` };
}));
router.post('/api/transactions/:id/reject', api((req) => {
  const tx = store.rejectTransaction(Number(req.params.id), req.actor);
  return { message: `Request #${tx.id} rejected` };
}));

router.post('/api/casino/:id/toggle', api((req) => {
  const g = store.toggleCasinoGame(Number(req.params.id));
  return { message: `${g.name} ${g.status === 'active' ? 'enabled' : 'disabled'}` };
}));
router.post('/api/casino/result', api((req) => {
  const b = req.body || {};
  const row = store.addCasinoResult(Number(b.gameId), b.result, req.actor);
  return { message: `Result declared for ${row.game}: ${row.result}` };
}));

router.post('/api/notices', api((req) => {
  const n = store.addNotice((req.body || {}).text);
  return { message: 'Notice added', noticeId: n.id };
}));
router.post('/api/notices/:id/toggle', api((req) => {
  const n = store.toggleNotice(Number(req.params.id));
  return { message: `Notice ${n.active ? 'activated' : 'hidden'}` };
}));
router.post('/api/notices/:id/delete', api((req) => {
  store.deleteNotice(Number(req.params.id));
  return { message: 'Notice deleted' };
}));

router.post('/api/settings', api((req) => {
  const b = req.body || {};
  store.updateSettings({
    siteName: b.siteName, marquee: b.marquee, whatsapp: b.whatsapp, apkUrl: b.apkUrl,
    minBet: b.minBet, maxBet: b.maxBet, maxProfit: b.maxProfit, maxMarketExposure: b.maxMarketExposure,
    maxFancyProfit: b.maxFancyProfit, oddsLimit: b.oddsLimit, betDelay: b.betDelay,
    bettingEnabled: !!b.bettingEnabled, casinoEnabled: !!b.casinoEnabled, signupEnabled: !!b.signupEnabled,
    demoEnabled: !!b.demoEnabled, popupEnabled: !!b.popupEnabled,
  });
  return { message: 'Settings saved successfully' };
}));

router.post('/api/password', api((req) => {
  const b = req.body || {};
  if (String(b.current || '') !== req.actor.password) throw new Error('Current password is incorrect');
  if (String(b.password || '').length < 4) throw new Error('New password must be at least 4 characters');
  if (b.password !== b.confirm) throw new Error('New password and confirmation do not match');
  store.setPassword(req.actor.id, b.password);
  return { message: 'Password updated successfully' };
}));

// Fallback for any unknown /admin path.
router.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ ok: false, message: 'API route not found' });
  res.redirect('/admin/dashboard');
});

// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => {
  console.error('[admin] error:', err);
  if (req.path.startsWith('/api/')) return res.status(500).json({ ok: false, message: 'Server error: ' + (err.message || 'unknown') });
  res.status(500).send(`<pre style="padding:20px;font-family:monospace">Admin panel error\n\n${String(err.stack || err.message || err).replace(/[<>&]/g, '')}</pre>`);
});

module.exports = router;
