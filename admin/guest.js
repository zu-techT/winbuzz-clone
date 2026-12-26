// Live guest data bridge. Pulls the same public feed the WinBuzz front-end uses
// (api.d221exch.com) so the admin panel lists real events, runners and markets.
const API_BASE = process.env.GUEST_API_BASE || 'https://api.d221exch.com';

const SPORTS = {
  1: 'Football', 2: 'Tennis', 4: 'Cricket', 5: 'Cricket', 6: 'Cricket', 7: 'Horse Racing',
  20: 'Cricket', 29: 'Cricket', 31: 'Tennis', 109: 'Tennis', 111: 'Tennis',
  4339: 'Greyhound Racing', 6422: 'Tennis', 6423: 'Tennis', 7511: 'Tennis', 7522: 'Tennis',
  7524: 'Tennis', 998917: 'Esports', 99990: 'Binary', 99991: 'Sports Book', 99994: 'Kabaddi',
  2378961: 'Politics',
};

const cache = new Map();

async function fetchJson(url, options = {}, timeoutMs = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
        Accept: 'application/json',
        Origin: 'https://winbuzz.biz',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) throw new Error(`guest api ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function parseIst(value) {
  if (!value) return null;
  // Guest API sends wall-clock IST strings in several formats:
  //   list:   "YYYY-MM-DD HH:mm:ss"
  //   detail: "YYYY-MM-DDTHH:mm:ss.000000Z" (same IST wall-clock with a Z suffix)
  // Read the date/time parts and interpret them as IST in both cases.
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)/.exec(String(value).trim());
  if (!m) return null;
  const time = m[2].length === 5 ? `${m[2]}:00` : m[2];
  const d = new Date(`${m[1]}T${time}+05:30`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function cached(key, ttlMs, loader) {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.promise;
  const promise = loader().catch((err) => {
    cache.delete(key);
    throw err;
  });
  cache.set(key, { expires: Date.now() + ttlMs, promise });
  return promise;
}

function normalizeListEvent(e) {
  const open = parseIst(e.open_date);
  const sportId = Number(e.event_type_id) || 0;
  const name = String(e.name || '').trim();
  return {
    id: Number(e.event_id) || Number(e.id) || 0,
    name,
    competition: String(e.competition_name || e.competition || '').trim() || '—',
    sportId,
    sportName: SPORTS[sportId] || `Sport ${sportId}`,
    openDate: open ? open.toISOString() : null,
    openDateRaw: e.open_date || '',
    inplay: Number(e.in_play) === 1,
    betAllow: Number(e.bet_allow) === 1,
    bmActive: Number(e.bm_active) === 1,
    fancyActive: Number(e.fancy_active) === 1,
    featured: Number(e.featured_event) === 1,
    source: 'guest',
  };
}

// Full live event list, filtered to the current/upcoming window and sorted
// in-play first. Cached for 60s.
async function getLiveEvents() {
  return cached('events', 60_000, async () => {
    const json = await fetchJson(`${API_BASE}/api/guest/events`);
    const raw = (json && json.data && Array.isArray(json.data.events)) ? json.data.events : [];
    const now = Date.now();
    const from = now - 24 * 3600 * 1000;
    const to = now + 11 * 24 * 3600 * 1000;
    const seen = new Set();
    const out = [];
    for (const e of raw) {
      const ev = normalizeListEvent(e);
      if (!ev.id || !ev.name || !ev.openDate || seen.has(ev.id)) continue;
      const ts = new Date(ev.openDate).getTime();
      if (ts < from || ts > to) continue;
      seen.add(ev.id);
      out.push(ev);
    }
    out.sort((a, b) => {
      if (a.inplay !== b.inplay) return a.inplay ? -1 : 1;
      return new Date(a.openDate) - new Date(b.openDate);
    });
    return out;
  });
}

function saneMin(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}
function saneMax(v, min, fallback) {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n >= 1 ? n : fallback;
}

function normRunner(r) {
  return {
    id: String(r.selection_id || r.runner_id || r.id || ''),
    name: String(r.name || r.runner_name || '').trim() || 'Runner',
    status: String(r.status || 'ACTIVE'),
  };
}

async function getEventDetail(id) {
  const key = `event:${id}`;
  return cached(key, 30_000, async () => {
    const json = await fetchJson(`${API_BASE}/api/guest/event/${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    const wrap = json && json.data && json.data.event;
    if (!wrap || !wrap.event) throw new Error('event not found');
    const ev = wrap.event;
    const matchOddsRaw = wrap.match_odds || {};
    const matchOdds = {
      id: String(matchOddsRaw.market_id || matchOddsRaw.id || ''),
      title: matchOddsRaw.market_name || 'Match Odds',
      minBet: saneMin(matchOddsRaw.min_bet, 100),
      maxBet: saneMax(matchOddsRaw.max_bet, saneMin(matchOddsRaw.min_bet, 100), 100000),
      maxProfit: Number(matchOddsRaw.max_market_profit || 0),
      delay: Number(matchOddsRaw.bet_delay || 0),
      status: Number(matchOddsRaw.status ?? 1),
      runners: (matchOddsRaw.runners || []).map(normRunner),
    };
    const bookmakers = (wrap.book_makers || []).map((b) => ({
      id: String(b.id || b.market_id || ''),
      marketId: String(b.market_id || ''),
      title: String(b.title || b.market_name || 'Bookmaker').trim(),
      minBet: saneMin(b.min_bet, 100),
      maxBet: saneMax(b.max_bet, saneMin(b.min_bet, 100), 100000),
      status: Number(b.status ?? 1),
      runners: (b.book_maker_odds || []).map(normRunner),
    }));
    const fancies = (wrap.fancy || []).map((f) => ({
      id: String(f.id || f.selection_id || ''),
      name: String(f.name || 'Fancy').trim(),
      fancyType: String(f.fancy_type || 'FANCY'),
      minBet: saneMin(f.min_bet, 100),
      maxBet: saneMax(f.max_bet, saneMin(f.min_bet, 100), 100000),
      status: Number(f.status ?? 1),
      suspended: Number(f.suspended || 0) === 1,
    }));
    const open = parseIst(ev.open_date);
    const sportId = Number(ev.event_type_id) || 0;
    return {
      id: Number(ev.id) || Number(id),
      name: String(ev.name || '').trim() || `Event ${id}`,
      competition: String(ev.competition_name || '').trim() || '—',
      sportId,
      sportName: SPORTS[sportId] || `Sport ${sportId}`,
      openDate: open ? open.toISOString() : null,
      inplay: Number(ev.in_play) === 1,
      betAllow: Number(ev.bet_allow) === 1,
      bmActive: Number(ev.bm_active) === 1,
      fancyActive: Number(ev.fancy_active) === 1,
      matchOdds,
      bookmakers,
      fancies,
      source: 'guest',
    };
  });
}

function clearCache() {
  cache.clear();
}

module.exports = { SPORTS, getLiveEvents, getEventDetail, clearCache };
