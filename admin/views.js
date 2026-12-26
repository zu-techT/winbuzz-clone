// Admin views: event board (dashboard), event detail & fancy position modal.
const store = require('./store');
const guest = require('./guest');
const ui = require('./ui');
const { h, money, num, fmtDate } = ui;

function qs(params) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v === '' || v == null || v === false) continue;
    u.set(k, String(v));
  }
  const s = u.toString();
  return s ? `?${s}` : '';
}

function applyEventState(ev) {
  const es = store.getEventState(ev.id);
  return {
    ...ev,
    inplay: es.inplay != null ? !!es.inplay : !!ev.inplay,
    betAllow: es.betAllow != null ? !!es.betAllow : !!ev.betAllow,
    bmActive: es.bmActive != null ? !!es.bmActive : !!ev.bmActive,
    fancyActive: es.fancyActive != null ? !!es.fancyActive : !!ev.fancyActive,
  };
}

// Live feed first, seeded local catalogue as fallback.
async function loadBoard() {
  let events = [];
  let live = false;
  let error = null;
  try {
    events = await guest.getLiveEvents();
    live = events.length > 0;
  } catch (err) {
    error = err.message;
  }
  if (!events.length) events = store.state.events.map((e) => ({ ...e }));
  return { events: events.map(applyEventState), live, error };
}

function hashStr(str) {
  let hash = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}
function defaultOdds(eventId, bucket, key, kind) {
  const hash = hashStr(`${eventId}:${bucket}:${key}`);
  let back;
  if (kind === 'fancy') back = 1.7 + (hash % 45) / 100;
  else if (kind === 'bm') back = 1.6 + (hash % 65) / 100;
  else back = 1.55 + (hash % 85) / 100;
  back = Math.round(back * 100) / 100;
  const lay = Math.round((back + 0.04 + ((hash >> 3) % 3) / 100) * 100) / 100;
  return { back, lay };
}
function oddFor(eventId, bucket, key, kind) {
  const saved = store.getOdds(eventId)[bucket];
  const cur = saved ? saved[key] : null;
  const base = defaultOdds(eventId, bucket, key, kind);
  return {
    back: cur && cur.back != null && cur.back !== '' ? Number(cur.back) : base.back,
    lay: cur && cur.lay != null && cur.lay !== '' ? Number(cur.lay) : base.lay,
  };
}

function pagination(page, pages, makeUrl) {
  if (pages <= 1) return '';
  const items = [];
  const push = (label, p, opts = {}) => {
    if (opts.disabled) items.push(`<li class="disabled"><a href="#!">${label}</a></li>`);
    else if (opts.active) items.push(`<li class="active"><a href="#!">${label}</a></li>`);
    else items.push(`<li class="waves-effect"><a href="${h(makeUrl(p))}">${label}</a></li>`);
  };
  push('<i class="material-icons">chevron_left</i>', page - 1, { disabled: page <= 1 });
  const nums = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => nums.add(n));
  if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => nums.add(n));
  const sorted = [...nums].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  let prev = 0;
  for (const n of sorted) {
    if (n - prev > 1) items.push('<li class="disabled"><a href="#!">…</a></li>');
    push(String(n), n, { active: n === page });
    prev = n;
  }
  push('<i class="material-icons">chevron_right</i>', page + 1, { disabled: page >= pages });
  return `<ul class="pagination adm-pagination">${items.join('')}</ul>`;
}

function sportImg(sportId, cls = 'list_ball_img') {
  return `<img class="${cls}" src="/assets/img/icon/${Number(sportId) || 0}.png" onerror="this.style.display='none'">`;
}

async function dashboardPage({ actor, csrf, query, state }) {
  const board = await loadBoard();
  const stats = store.actorStats(actor);
  const events = board.events;

  const countsByName = {};
  events.forEach((e) => { countsByName[e.sportName] = (countsByName[e.sportName] || 0) + 1; });
  const inplayCount = events.filter((e) => e.inplay).length;
  const todayStart = ui.istDayStart(ui.fmtDateInput(new Date()));
  let todayPL = 0;
  try {
    const plToday = store.profitLoss(actor, { fromMs: todayStart, toMs: Date.now() + 1000 });
    todayPL = plToday.totalPL;
  } catch (err) { todayPL = 0; }

  const rawSport = String(query.sport || '').trim();
  const sportFilterName = rawSport && !/^\d+$/.test(rawSport) ? rawSport : '';
  const sportFilterId = !sportFilterName ? (Number(rawSport) || 0) : 0;
  const sportFilter = sportFilterName || (sportFilterId ? String(sportFilterId) : '');
  const q = String(query.q || '').trim();
  const qLower = q.toLowerCase();
  const inplayOnly = query.inplay === '1';
  const filtered = events.filter((e) => {
    if (sportFilterName && e.sportName !== sportFilterName) return false;
    if (sportFilterId && e.sportId !== sportFilterId) return false;
    if (inplayOnly && !e.inplay) return false;
    if (qLower && !(`${e.name} ${e.competition} ${e.id}`.toLowerCase().includes(qLower))) return false;
    return true;
  });

  const perPage = 25;
  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(pages, Math.max(1, Number(query.page) || 1));
  const rows = filtered.slice((page - 1) * perPage, page * perPage);
  const makeUrl = (p) => `/admin/dashboard${qs({ sport: sportFilter, q, inplay: inplayOnly ? '1' : '', page: p > 1 ? p : '' })}`;

  // Sport pills: grouped by sport name (the feed uses several ids for Cricket,
  // Tennis, etc.), the main sports first and then anything else in the feed.
  const preferredNames = ['Cricket', 'Football', 'Tennis', 'Horse Racing', 'Greyhound Racing', 'Kabaddi', 'Politics', 'Esports'];
  const sportNames = [...new Set([...preferredNames.filter((n) => countsByName[n]), ...Object.keys(countsByName)])];
  const iconForName = (name) => {
    const found = events.find((e) => e.sportName === name);
    return found ? found.sportId : 0;
  };
  const pills = [`<a href="/admin/dashboard${qs({ q, inplay: inplayOnly ? '1' : '' })}" class="sport-pill ${!sportFilter ? 'active' : ''}">All <span>${events.length}</span></a>`]
    .concat(sportNames.map((name) => `<a href="/admin/dashboard${qs({ sport: name, q, inplay: inplayOnly ? '1' : '' })}" class="sport-pill ${sportFilterName === name ? 'active' : ''}">${sportImg(iconForName(name), 'pill-icon')}${h(name)} <span>${countsByName[name] || 0}</span></a>`))
    .join('');

  const statCards = `
    <div class="row stat-row">
      <div class="col s6 m6 l3"><div class="stat-card"><div class="sc-icon sc-blue"><i class="material-icons">sports_cricket</i></div><div><div class="sc-label">Live Events</div><div class="sc-value">${events.length}</div><div class="sc-sub">${board.live ? 'Live feed connected' : 'Offline catalogue'} · ${inplayCount} in-play</div></div></div></div>
      <div class="col s6 m6 l3"><div class="stat-card"><div class="sc-icon sc-green"><i class="material-icons">group</i></div><div><div class="sc-label">My Users</div><div class="sc-value">${stats.users}</div><div class="sc-sub">Masters &amp; clients</div></div></div></div>
      <div class="col s6 m6 l3"><div class="stat-card"><div class="sc-icon sc-amber"><i class="material-icons">account_balance_wallet</i></div><div><div class="sc-label">Open Exposure</div><div class="sc-value">${money(stats.exposure)}</div><div class="sc-sub">Matched bets</div></div></div></div>
      <div class="col s6 m6 l3"><div class="stat-card"><div class="sc-icon ${todayPL >= 0 ? 'sc-green' : 'sc-red'}"><i class="material-icons">trending_up</i></div><div><div class="sc-label">Today's P/L</div><div class="sc-value ${todayPL >= 0 ? 'val-green' : 'val-red'}">${money(todayPL)}</div><div class="sc-sub">Settled today</div></div></div></div>
    </div>`;

  const rowsHtml = rows.length ? rows.map((e) => {
    const fav = store.isFavorite(e.id);
    return `<tr data-event-row="${e.id}">
      <td class="td-star"><a href="#" class="star-btn" data-post="/admin/api/favorite/${e.id}" title="${fav ? 'Remove favourite' : 'Mark favourite'}"><img src="/admin/static/images/${fav ? 'star-selected' : 'star'}.svg" width="16" height="16" alt="★"></a></td>
      <td class="td-sport">${sportImg(e.sportId)}<span class="sport-name">${h(e.sportName)}</span></td>
      <td class="td-event">
        <a class="event-name" href="/admin/event/${e.id}">${h(e.name)}</a>
        <div class="event-sub">${h(e.competition)} <span class="dot">•</span> ID ${e.id} ${e.inplay ? '<span class="inplay-badge"><i class="material-icons">bolt</i>In-Play</span>' : ''}</div>
      </td>
      <td class="td-date nowrap">${fmtDate(e.openDate)}<div class="event-sub">IST</div></td>
      <td class="td-switch">${ui.sw(`data-toggle="/admin/api/event/${e.id}/toggle" data-field="inplay"`, e.inplay)}</td>
      <td class="td-switch">${ui.sw(`data-toggle="/admin/api/event/${e.id}/toggle" data-field="betAllow"`, e.betAllow)}<div class="mini-tags"><span class="${e.bmActive ? 'on' : 'off'}">BM</span><span class="${e.fancyActive ? 'on' : 'off'}">F</span></div></td>
      <td class="td-actions nowrap">
        <a class="btn btn-small btn_cricket_edit" href="/admin/event/${e.id}">Edit</a>
        <a class="btn btn-small btn_book_maker" href="/admin/event/${e.id}#bookmaker">BM</a>
        <a class="btn btn-small btn_fancy" href="/admin/event/${e.id}#fancy">Fancy</a>
      </td>
    </tr>`;
  }).join('') : `<tr><td colspan="7" class="empty-cell"><i class="material-icons">sports_score</i><div>No events found for the selected filters.</div></td></tr>`;

  const body = `
    <div class="page-head">
      <div><h5 class="page-title">Dashboard <small>Event Board</small></h5></div>
      <div class="page-actions">
        <span class="feed-pill ${board.live ? 'feed-live' : 'feed-local'}"><i class="material-icons">${board.live ? 'wifi' : 'storage'}</i>${board.live ? 'Live Exchange Feed' : 'Local Catalogue'}</span>
        <a href="/admin/dashboard" class="btn btn-small waves-effect"><i class="material-icons left">refresh</i>Refresh</a>
      </div>
    </div>
    ${statCards}
    <div class="card board-card">
      <div class="card-content">
        <div class="board-toolbar">
          <div class="sport-pills">${pills}</div>
          <form method="GET" action="/admin/dashboard" class="board-search">
            ${sportFilter ? `<input type="hidden" name="sport" value="${h(sportFilter)}">` : ''}
            ${inplayOnly ? '<input type="hidden" name="inplay" value="1">' : ''}
            <div class="search-box"><i class="material-icons">search</i><input type="text" name="q" value="${h(q)}" placeholder="Search event, series or ID"></div>
            <button class="btn btn-small waves-effect" type="submit">Search</button>
            <a href="/admin/dashboard${qs({ sport: sportFilter || '', q, inplay: inplayOnly ? '' : '1' })}" class="btn btn-small waves-effect ${inplayOnly ? 'btn-green' : 'btn-grey'}"><i class="material-icons left">bolt</i>In-Play</a>
          </form>
        </div>
        <div class="table-responsive">
          <table class="event-list adm-events-table">
            <thead><tr><th></th><th>Sport</th><th>Event</th><th>Date / Time</th><th>In-Play</th><th>Betting</th><th>Actions</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div class="table-footer">
          <div class="adm-muted">Showing <b>${total ? (page - 1) * perPage + 1 : 0}–${Math.min(total, page * perPage)}</b> of <b>${total}</b> events${board.live ? '' : (board.error ? ` · live feed error: ${h(board.error)}` : '')}</div>
          ${pagination(page, pages, makeUrl)}
        </div>
      </div>
    </div>`;

  return ui.layout({ title: 'Dashboard', csrf, actor, active: 'dashboard', body, state });
}

function localEventDetail(local, bets) {
  const names = [];
  bets.filter((b) => b.eventId === Number(local.id) && b.market !== 'Fancy').forEach((b) => { if (!names.includes(b.runner)) names.push(b.runner); });
  if (!names.length) {
    const parts = String(local.name || '').split(/\s+v\s+/i);
    names.push(parts[0] || 'Team A', parts[1] || 'Team B');
  }
  const runners = names.map((n, i) => ({ id: `r${i + 1}`, name: n, status: 'ACTIVE' }));
  const fancyMap = new Map();
  bets.filter((b) => b.eventId === Number(local.id) && b.market === 'Fancy').forEach((b) => {
    if (!fancyMap.has(String(b.fancyId))) fancyMap.set(String(b.fancyId), { id: String(b.fancyId), name: b.fancyName, fancyType: 'FANCY', minBet: 100, maxBet: 50000, status: 1 });
  });
  return {
    ...local,
    betAllow: local.betAllow !== false,
    matchOdds: { id: '1', title: 'Match Odds', minBet: 100, maxBet: 100000, maxProfit: 500000, status: 1, runners },
    bookmakers: [{ id: 'b1', title: 'Bookmaker', minBet: 100, maxBet: 250000, status: 1, runners: runners.map((r) => ({ ...r })) }],
    fancies: [...fancyMap.values()],
    source: 'local',
  };
}

function runnerRows(eventId, bucket, runners, kind, minBet, maxBet) {
  if (!runners.length) return `<tr><td colspan="5" class="empty-cell small">No runners available for this market.</td></tr>`;
  return runners.map((r) => {
    const o = oddFor(eventId, bucket, r.id, kind);
    return `<tr>
      <td class="runner-name">${h(r.name)}${r.status && r.status !== 'ACTIVE' ? ` <span class="status-badge sb-grey">${h(r.status)}</span>` : ''}</td>
      <td><input class="odds-input back-input" type="number" step="0.01" min="1.01" name="odd_${h(r.id)}_back" value="${o.back.toFixed(2)}" aria-label="Back odds"></td>
      <td><input class="odds-input lay-input" type="number" step="0.01" min="1.01" name="odd_${h(r.id)}_lay" value="${o.lay.toFixed(2)}" aria-label="Lay odds"></td>
      <td class="nowrap">${money(minBet)}</td>
      <td class="nowrap">${money(maxBet)}</td>
    </tr>`;
  }).join('');
}

async function eventDetailPage({ actor, csrf, eventId, state }) {
  const id = Number(eventId);
  const bets = store.betsForEvent(id);
  const local = state.events.find((e) => e.id === id);
  let detail = null;
  try { detail = await guest.getEventDetail(id); } catch (err) { detail = null; }
  let ev;
  if (detail) ev = detail;
  else if (local) ev = localEventDetail(local, bets);
  else if (bets.length) ev = localEventDetail({ id, name: bets[0].eventName, competition: bets[0].competition || '—', sportId: bets[0].sportId || 4, sportName: store.SPORTS[bets[0].sportId] || 'Sports', openDate: bets[0].createdAt, inplay: false, betAllow: true, bmActive: true, fancyActive: true }, bets);
  else return null;

  ev = applyEventState(ev);
  const fav = store.isFavorite(ev.id);
  const mo = ev.matchOdds || { runners: [], minBet: 100, maxBet: 100000 };
  const bookmakers = ev.bookmakers || [];
  const allFancies = ev.fancies || [];
  const fancies = allFancies.slice(0, 25);

  const favBtn = `<a href="#" class="btn btn-small waves-effect ${fav ? 'btn-amber' : 'btn-grey'}" data-post="/admin/api/favorite/${ev.id}" title="Favourite"><i class="material-icons left">${fav ? 'star' : 'star_border'}</i>${fav ? 'Favourite' : 'Favourite'}</a>`;

  const matchCard = `
    <div class="card market-card" id="matchOdds">
      <div class="card-content">
        <div class="card-head">
          <h6><span class="mkt-swatch back-swatch"></span>Match Odds</h6>
          <span class="mini-chips">Min ${money(mo.minBet)} · Max ${money(mo.maxBet)} · Delay ${Number(mo.delay || 0)}s</span>
        </div>
        <form data-api-form="/admin/api/event/${ev.id}/odds" data-reload="false" class="odds-form">
          <input type="hidden" name="bucket" value="match">
          <div class="table-responsive">
            <table class="table-ui odds-table">
              <thead><tr><th>Runner</th><th>Back</th><th>Lay</th><th>Min Bet</th><th>Max Bet</th></tr></thead>
              <tbody>${runnerRows(ev.id, 'match', mo.runners, 'match', mo.minBet, mo.maxBet)}</tbody>
            </table>
          </div>
          <div class="odds-actions"><button class="btn btn-small waves-effect" type="submit"><i class="material-icons left">save</i>Update Odds</button></div>
        </form>
      </div>
    </div>`;

  const bookmakerCards = bookmakers.length ? bookmakers.map((bm) => {
    const bucket = `bm:${bm.id}`;
    return `<div class="card market-card bm-card" id="bm-${h(bm.id)}">
      <div class="card-content">
        <div class="card-head">
          <h6><span class="mkt-swatch bm-swatch"></span>${h(bm.title || 'Bookmaker')} ${ui.sw(`data-toggle="/admin/api/event/${ev.id}/toggle" data-field="bmActive"`, ev.bmActive)}</h6>
          <span class="mini-chips">Min ${money(bm.minBet)} · Max ${money(bm.maxBet)}</span>
        </div>
        <form data-api-form="/admin/api/event/${ev.id}/odds" data-reload="false" class="odds-form">
          <input type="hidden" name="bucket" value="${h(bucket)}">
          <div class="table-responsive">
            <table class="table-ui odds-table">
              <thead><tr><th>Runner</th><th>Back</th><th>Lay</th><th>Min Bet</th><th>Max Bet</th></tr></thead>
              <tbody>${runnerRows(ev.id, bucket, bm.runners || [], 'bm', bm.minBet, bm.maxBet)}</tbody>
            </table>
          </div>
          <div class="odds-actions"><button class="btn btn-small waves-effect" type="submit"><i class="material-icons left">save</i>Update ${h(bm.title || 'Bookmaker')}</button></div>
        </form>
      </div>
    </div>`;
  }).join('') : `<div class="card market-card"><div class="card-content"><div class="card-head"><h6><span class="mkt-swatch bm-swatch"></span>Bookmaker</h6></div><p class="adm-muted" style="margin:0">No bookmaker markets are available for this event right now.</p></div></div>`;

  const fancyRows = fancies.length ? fancies.map((f) => {
    const o = oddFor(ev.id, 'fancy', f.id, 'fancy');
    return `<tr data-fancy-row="${h(f.id)}">
      <td class="runner-name">${h(f.name)}<div class="event-sub">${h(f.fancyType || 'FANCY')}</div></td>
      <td><input class="odds-input fancy-back" type="number" step="0.01" min="1.01" value="${o.back.toFixed(2)}" aria-label="Fancy back"></td>
      <td><input class="odds-input fancy-lay" type="number" step="0.01" min="1.01" value="${o.lay.toFixed(2)}" aria-label="Fancy lay"></td>
      <td class="fancy-limits"><span>${money(f.minBet)}</span><span class="fl-max">Max ${money(f.maxBet)}</span></td>
      <td><button class="btn btn-small btn_fancy" type="button" data-fancy-save="${h(f.id)}" data-event="${ev.id}">Save</button></td>
    </tr>`;
  }).join('') : `<tr><td colspan="5" class="empty-cell small">No fancy markets are open for this event.</td></tr>`;

  const eventBets = bets.slice(0, 12);
  const betsRows = eventBets.length ? eventBets.map((b) => {
    const u = store.getUser(b.userId);
    const label = b.market === 'Fancy' ? `${b.fancyName || 'Fancy'} — ${b.runner}` : b.runner;
    return `<tr class="${b.type === 'back' ? 'row-back' : 'row-lay'}">
      <td>${h(u ? u.username : `#${b.userId}`)}</td>
      <td>${h(b.market)}<div class="event-sub">${h(label)}</div></td>
      <td>${h(b.type === 'back' ? 'Back' : 'Lay')} @ ${Number(b.odds).toFixed(2)}</td>
      <td class="nowrap">${money(b.stake)}</td>
      <td>${ui.statusBadge(b.status)}</td>
      <td class="nowrap ${b.pl > 0 ? 'val-green' : b.pl < 0 ? 'val-red' : ''}">${b.pl == null ? '—' : money(b.pl)}</td>
    </tr>`;
  }).join('') : `<tr><td colspan="6" class="empty-cell small">No bets have been placed on this event yet.</td></tr>`;

  const body = `
    <div class="page-head">
      <div>
        <a class="back-link" href="/admin/dashboard"><i class="material-icons">arrow_back</i>Back to Events</a>
        <h5 class="page-title">${h(ev.name)}</h5>
        <div class="ev-subline">${h(ev.competition)} <span class="dot">•</span> Event ID ${ev.id} ${ev.source === 'local' ? '<span class="status-badge sb-amber">Local Data</span>' : '<span class="status-badge sb-green">Live Feed</span>'}</div>
      </div>
      <div class="page-actions">${favBtn}</div>
    </div>
    <div class="card ev-head-card">
      <div class="card-content">
        <div class="row" style="margin-bottom:0">
          <div class="col s12 l6">
            <div class="ev-facts">
              <span class="ev-fact">${sportImg(ev.sportId)} ${h(ev.sportName)}</span>
              <span class="ev-fact"><i class="material-icons tiny">schedule</i>${fmtDate(ev.openDate)} IST</span>
              <span class="ev-fact"><i class="material-icons tiny">tag</i>Min Bet ${money(state.settings.minBet)}</span>
            </div>
          </div>
          <div class="col s12 l6">
            <div class="ev-switches">
              <div class="ev-sw">${ui.sw(`data-toggle="/admin/api/event/${ev.id}/toggle" data-field="inplay"`, ev.inplay)}<span>In-Play</span></div>
              <div class="ev-sw">${ui.sw(`data-toggle="/admin/api/event/${ev.id}/toggle" data-field="betAllow"`, ev.betAllow)}<span>Bet Allow</span></div>
              <div class="ev-sw">${ui.sw(`data-toggle="/admin/api/event/${ev.id}/toggle" data-field="bmActive"`, ev.bmActive)}<span>Bookmaker</span></div>
              <div class="ev-sw">${ui.sw(`data-toggle="/admin/api/event/${ev.id}/toggle" data-field="fancyActive"`, ev.fancyActive)}<span>Fancy</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="row ev-grid">
      <div class="col s12 l7">
        ${matchCard}
        <div class="section-heading" id="bookmaker"><i class="material-icons">menu_book</i>Bookmaker Markets <span class="count-pill">${bookmakers.length}</span></div>
        ${bookmakerCards}
      </div>
      <div class="col s12 l5">
        <div class="card market-card" id="fancy">
          <div class="card-content">
            <div class="card-head">
              <h6><span class="mkt-swatch fancy-swatch"></span>Fancy Markets <span class="count-pill">${allFancies.length}</span></h6>
              <span class="mini-chips">Back (Yes) / Lay (No)</span>
            </div>
            <div class="table-responsive">
              <table class="table-ui odds-table fancy-table">
                <thead><tr><th>Fancy</th><th>Back</th><th>Lay</th><th>Min / Max</th><th></th></tr></thead>
                <tbody>${fancyRows}</tbody>
              </table>
            </div>
            ${allFancies.length > fancies.length ? `<p class="adm-muted" style="margin:8px 0 0">Showing first ${fancies.length} of ${allFancies.length} fancy markets.</p>` : ''}
          </div>
        </div>
        <div class="card market-card">
          <div class="card-content">
            <div class="card-head">
              <h6><i class="material-icons" style="vertical-align:middle;font-size:19px;margin-right:4px">receipt_long</i>Recent Bets on this Event</h6>
              <a href="/admin/bets?event=${ev.id}" class="mini-chips">View all in Bets</a>
            </div>
            <div class="table-responsive">
              <table class="table-ui adm-mini-table">
                <thead><tr><th>User</th><th>Market / Selection</th><th>Bet</th><th>Stake</th><th>Status</th><th>P/L</th></tr></thead>
                <tbody>${betsRows}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>`;

  return ui.layout({ title: ev.name, csrf, actor, active: 'event', body, state });
}

function fancyPositionHtml(pos) {
  const table = (title, kind, bets, totals) => {
    const rows = bets.length ? bets.map((b) => `<tr>
        <td>${h(b.username)}</td>
        <td>${h(b.type === 'back' ? 'Back' : 'Lay')} ${h(b.runner)}</td>
        <td>${Number(b.odds).toFixed(2)}</td>
        <td>${money(b.stake)}</td>
        <td class="val-green">${money(b.win)}</td>
        <td class="val-red">${money(-b.lose)}</td>
      </tr>`).join('') : '<tr><td colspan="6" class="empty-cell small">No bets on this side yet.</td></tr>';
    return `<div class="fancy-side ${kind}">
      <table class="admb-table">
        <thead><tr><th colspan="6" class="fancy-side-title">${h(title)}</th></tr>
        <tr><th>User</th><th>Bet</th><th>Odds</th><th>Stake</th><th>Win</th><th>Lose</th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><td colspan="3"><b>Total (${bets.length})</b></td><td><b>${money(totals.stake)}</b></td><td class="val-green"><b>${money(totals.win)}</b></td><td class="val-red"><b>${money(-totals.lose)}</b></td></tr></tfoot>
      </table>
    </div>`;
  };
  return `<h4>${h(pos.fancyName)}</h4>
    <p class="adm-muted" style="margin:-6px 0 14px">${h(pos.eventName)} <span class="dot">•</span> Fancy ID ${h(pos.fancyId)} <span class="dot">•</span> Fancy Run Position</p>
    <div class="chip-summery row fancy-pos-row">
      <div class="col s12 m6">${table('Plus Side — No / Lay Yes', 'plus-side', pos.plusBets, pos.plusTotals)}</div>
      <div class="col s12 m6">${table('Minus Side — Yes / Lay No', 'minus-side', pos.minusBets, pos.minusTotals)}</div>
    </div>`;
}

module.exports = { dashboardPage, eventDetailPage, fancyPositionHtml, loadBoard, applyEventState, fmtDate };
