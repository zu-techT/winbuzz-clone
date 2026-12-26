// Admin views: users, statements, P/L, bets, casino, transactions, notices, settings.
const store = require('./store');
const guest = require('./guest');
const ui = require('./ui');
const { h, money, num, fmtDate, fmtDateInput, istDayStart, istDayEnd, field, input, numInput, select, checkboxField, statusBadge, roleBadge, sw } = ui;

const DAY = 86400000;

function tabs(items) {
  return `<ul class="tabs adm-tabs">${items.map((i) => `<li class="tab"><a href="${i.href}" class="${i.active ? 'active' : ''}">${h(i.label)}${i.count != null ? ` <span class="tab-count">${i.count}</span>` : ''}</a></li>`).join('')}</ul>`;
}
function pageHead(title, sub, actions = '') {
  return `<div class="page-head"><div><h5 class="page-title">${h(title)}${sub ? ` <small>${h(sub)}</small>` : ''}</h5></div><div class="page-actions">${actions}</div></div>`;
}
function statBox(label, value, sub = '', cls = '') {
  return `<div class="stat-card stat-mini"><div><div class="sc-label">${h(label)}</div><div class="sc-value ${cls}">${value}</div>${sub ? `<div class="sc-sub">${sub}</div>` : ''}</div></div>`;
}
function totalMoney(v) { return money(v); }

// ------------------------------------------------------------------- USERS
function userScopeClause(actor) {
  return store.visibleUsers(actor).map((u) => u.id);
}

function usersPage({ actor, csrf, query, state }) {
  const all = store.visibleUsers(actor);
  const type = ['super', 'master', 'client'].includes(query.type) ? query.type : '';
  const list = type ? all.filter((u) => u.role === type) : all;
  const q = String(query.q || '').trim().toLowerCase();
  const filtered = q ? list.filter((u) => `${u.username} ${u.name} ${u.city || ''} ${u.phone || ''}`.toLowerCase().includes(q)) : list;

  const counts = { '': all.length, super: 0, master: 0, client: 0 };
  all.forEach((u) => { counts[u.role] = (counts[u.role] || 0) + 1; });

  const rows = filtered.map((u) => {
    const isSelf = u.id === actor.id;
    const pl = store.userPL(u.id);
    const exp = store.userExposure(u.id);
    const canHaveChild = u.role !== 'client';
    const canAdjust = !isSelf && store.inScope(actor, u.id);
    const actions = [
      canHaveChild ? `<a class="btn btn-small btn_add_child" href="/admin/users/new?parent=${u.id}" title="Add Child"><i class="material-icons">person_add</i></a>` : '',
      `<a class="btn btn-small btn_account_statement" href="/admin/statement?user=${u.id}" title="Account Statement"><i class="material-icons">receipt_long</i></a>`,
      `<a class="btn btn-small btn_profit_loss" href="/admin/profit-loss?user=${u.id}" title="Profit / Loss"><i class="material-icons">trending_up</i></a>`,
      `<a class="btn btn-small btn_bet_history" href="/admin/bets?user=${u.id}" title="Bet History"><i class="material-icons">history</i></a>`,
      `<a class="btn btn-small btn_settlement" href="/admin/bets?user=${u.id}&tab=matched" title="Settlement / Matched Bets"><i class="material-icons">done_all</i></a>`,
      canAdjust ? `<button type="button" class="btn btn-small btn_deposit" data-user-modal="deposit" data-user="${u.id}" data-username="${h(u.username)}" title="Deposit"><i class="material-icons">arrow_downward</i></button>` : '',
      canAdjust ? `<button type="button" class="btn btn-small btn_withdraw" data-user-modal="withdraw" data-user="${u.id}" data-username="${h(u.username)}" title="Withdraw"><i class="material-icons">arrow_upward</i></button>` : '',
      `<a class="btn btn-small btn_settings" href="/admin/user/${u.id}" title="Settings"><i class="material-icons">settings</i></a>`,
    ].filter(Boolean).join('');

    const parent = u.parentId ? store.getUser(u.parentId) : null;
    return `<tr>
      <td><span class="type-cell">${roleBadge(u.role)}<span>${h(store.roleLabel(u.role))}</span></span></td>
      <td><a class="user-link" href="/admin/user/${u.id}">${h(u.username)}</a>${isSelf ? ' <span class="you-tag">you</span>' : ''}<div class="event-sub">${h(u.name)}</div></td>
      <td class="nowrap">${parent ? h(parent.username) : '<span class="adm-muted">—</span>'}</td>
      <td class="nowrap"><b>${money(u.balance)}</b></td>
      <td class="nowrap">${money(exp)}</td>
      <td class="nowrap ${pl > 0 ? 'val-green' : pl < 0 ? 'val-red' : ''}"><b>${money(pl)}</b></td>
      <td class="nowrap">${money(u.creditRef)}</td>
      <td>${statusBadge(u.status)}</td>
      <td class="td-actions nowrap">${actions}</td>
    </tr>`;
  }).join('');

  const tabCounts = { all: counts[''], super: counts.super, master: counts.master, client: counts.client };
  const tabHtml = tabs([
    { href: `/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`, label: 'All Users', active: !type, count: tabCounts.all },
    { href: `/admin/users?type=master${q ? `&q=${encodeURIComponent(q)}` : ''}`, label: 'Masters', active: type === 'master', count: tabCounts.master },
    { href: `/admin/users?type=client${q ? `&q=${encodeURIComponent(q)}` : ''}`, label: 'Clients', active: type === 'client', count: tabCounts.client },
    { href: `/admin/users?type=super${q ? `&q=${encodeURIComponent(q)}` : ''}`, label: 'Super Admin', active: type === 'super', count: tabCounts.super },
  ]);

  const body = `
    ${pageHead('Users', 'Manage masters, clients, balances and limits', `<a href="/admin/users/new" class="btn btn-small waves-effect"><i class="material-icons left">person_add</i>Add User</a>`)}
    <div class="row stat-row">
      <div class="col s12 m6 l3"><div class="stat-card stat-mini"><div class="sc-icon sc-blue"><i class="material-icons">groups</i></div><div><div class="sc-label">Total Users</div><div class="sc-value">${all.length}</div><div class="sc-sub">${counts.master + (counts.super || 0)} masters · ${counts.client} clients</div></div></div></div>
      <div class="col s12 m6 l3">${statBox('Clients Balance', money(all.filter((u) => u.role === 'client').reduce((s, u) => s + u.balance, 0)), 'Available funds')}</div>
      <div class="col s12 m6 l3">${statBox('Open Exposure', money(all.reduce((s, u) => s + store.userExposure(u.id), 0)), 'Matched bets')}</div>
      <div class="col s12 m6 l3">${statBox('Settled Net P/L', money(all.reduce((s, u) => s + store.userPL(u.id), 0)), 'Clients + masters')}</div>
    </div>
    <div class="card">
      <div class="card-content">
        ${tabHtml}
        <div class="table-tools">
          <form method="GET" action="/admin/users" class="table-search">
            ${type ? `<input type="hidden" name="type" value="${h(type)}">` : ''}
            <div class="search-box"><i class="material-icons">search</i><input type="text" name="q" value="${h(query.q || '')}" placeholder="Search username, name, city or phone"></div>
            <button class="btn btn-small waves-effect" type="submit">Search</button>
          </form>
          <span class="adm-muted">${filtered.length} user${filtered.length === 1 ? '' : 's'}</span>
        </div>
        <div class="table-responsive">
          <table class="table-ui adm-users-table">
            <thead><tr><th>Type</th><th>Username</th><th>Parent</th><th>Balance</th><th>Exposure</th><th>P/L</th><th>Credit Ref</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>${rows || `<tr><td colspan="9" class="empty-cell"><i class="material-icons">person_off</i><div>No users found.</div></td></tr>`}</tbody>
          </table>
        </div>
      </div>
    </div>`;
  return ui.layout({ title: 'Users', csrf, actor, active: 'users', body, state });
}

function userNewPage({ actor, csrf, query, state }) {
  const all = store.visibleUsers(actor);
  const parentChoices = all.filter((u) => u.role !== 'client' && (actor.role === 'super' ? true : u.id === actor.id || store.inScope(actor, u.id)));
  const parents = parentChoices.length ? parentChoices : [actor];
  const defaultParent = Number(query.parent) && parents.some((p) => p.id === Number(query.parent)) ? Number(query.parent) : (parents.find((p) => p.role === 'master') || parents[0]).id;
  const roles = actor.role === 'super' ? [['client', 'Client'], ['master', 'Master']] : [['client', 'Client']];
  const pOpts = parents.map((p) => [p.id, `${p.username} — ${p.name} (${store.roleLabel(p.role)})`]);

  const body = `
    ${pageHead('Add User', 'Create a new master or client account')}
    <div class="row">
      <div class="col s12 l8">
        <div class="card form-ui">
          <div class="card-content">
            <h4>New User Details</h4>
            <form data-api-form="/admin/api/users">
              <div class="row" style="margin-bottom:0">
                <div class="col s12 m6">${field('Parent (Master / Admin)', select('parentId', pOpts, defaultParent))}</div>
                <div class="col s12 m6">${field('Role', select('role', roles, 'client'))}</div>
                <div class="col s12 m6">${field('Username', input('username', '', 'placeholder="e.g. rahul12" autocomplete="off" required'))}</div>
                <div class="col s12 m6">${field('Password', input('password', '', 'placeholder="Min 4 characters" autocomplete="new-password" required'))}</div>
                <div class="col s12 m6">${field('Full Name', input('name', '', 'placeholder="e.g. Rahul Verma" required'))}</div>
                <div class="col s12 m6">${field('Phone', input('phone', '', 'placeholder="10 digit mobile"'))}</div>
                <div class="col s12 m6">${field('City', input('city', '', 'placeholder="City"'))}</div>
                <div class="col s12 m6">${field('Opening Balance (₹)', numInput('openingBalance', 0, 'min="0" step="1"'))}</div>
                <div class="col s12 m6">${field('Credit Reference (₹)', numInput('creditRef', 0, 'min="0" step="1"'))}</div>
              </div>
              <div class="form-subhead">Betting Limits</div>
              <div class="row" style="margin-bottom:0">
                <div class="col s6 m4">${field('Min Bet (₹)', numInput('minBet', 100, 'min="0"'))}</div>
                <div class="col s6 m4">${field('Max Bet (₹)', numInput('maxBet', 50000, 'min="0"'))}</div>
                <div class="col s6 m4">${field('Max Profit (₹)', numInput('maxProfit', 100000, 'min="0"'))}</div>
                <div class="col s6 m4">${field('Match Odds Max Stake', numInput('matchOddsMax', 50000, 'min="0"'))}</div>
                <div class="col s6 m4">${field('Bookmaker Max Stake', numInput('bookmakerMax', 25000, 'min="0"'))}</div>
                <div class="col s6 m4">${field('Fancy Max Stake', numInput('fancyMax', 25000, 'min="0"'))}</div>
              </div>
              <div class="form-subhead">Share / Commission (%)</div>
              <div class="row" style="margin-bottom:0">
                <div class="col s6 m3">${field('Match Odds', numInput('matchOdds', 20, 'min="0" max="100"'))}</div>
                <div class="col s6 m3">${field('Bookmaker', numInput('bookmaker', 30, 'min="0" max="100"'))}</div>
                <div class="col s6 m3">${field('Fancy', numInput('fancy', 30, 'min="0" max="100"'))}</div>
                <div class="col s6 m3">${field('Casino', numInput('casino', 20, 'min="0" max="100"'))}</div>
              </div>
              <div class="form-actions">
                <a href="/admin/users" class="btn-flat waves-effect">Cancel</a>
                <button type="submit" class="btn waves-effect"><i class="material-icons left">save</i>Create User</button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="col s12 l4">
        <div class="card help-card"><div class="card-content">
          <h6>Quick Tips</h6>
          <ul class="help-list">
            <li><b>Master</b> accounts can create and manage their own clients (only Super Admin can create masters).</li>
            <li><b>Client</b> accounts place bets and appear in the statement, P/L and bet reports.</li>
            <li>An <b>Opening Balance</b> is posted to the user's ledger as their first credit entry.</li>
            <li>Limits can be changed any time from the user's settings page.</li>
            <li>Demo credentials for the panel itself: <b>admin / admin123</b>.</li>
          </ul>
        </div></div>
      </div>
    </div>`;
  return ui.layout({ title: 'Add User', csrf, actor, active: 'user-new', body, state });
}

function userSettingsPage({ actor, csrf, user: u, state }) {
  const exp = store.userExposure(u.id);
  const pl = store.userPL(u.id);
  const parent = u.parentId ? store.getUser(u.parentId) : null;
  const isSelf = u.id === actor.id;
  const canAdjust = !isSelf;
  const st = store.statement(u.id, null, null);
  const recentLedger = st.rows.slice(-8).reverse();
  const recentBets = state.bets.filter((b) => b.userId === u.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);
  const L = u.limits || {};
  const S = u.share || {};
  const related = [...new Set([u.id, ...store.descendantIds(u.id)])].map(store.getUser).filter(Boolean);

  const ledgerRows = recentLedger.length ? recentLedger.map((r) => `<tr>
      <td class="nowrap">${fmtDate(r.date)}</td><td>${h(r.description)}</td>
      <td class="nowrap val-green">${r.credit ? money(r.credit) : '—'}</td>
      <td class="nowrap val-red">${r.debit ? money(r.debit) : '—'}</td>
      <td class="nowrap">${money(r.balance)}</td></tr>`).join('') : '<tr><td colspan="5" class="empty-cell small">No ledger entries yet.</td></tr>';

  const betRows = recentBets.length ? recentBets.map((b) => `<tr>
      <td class="nowrap">${fmtDate(b.createdAt, false)}</td><td>${h(b.eventName)}</td>
      <td>${h(b.market)}${b.market === 'Fancy' ? ` — ${h(b.fancyName)}` : ` — ${h(b.runner)}`}</td>
      <td>${h(b.type === 'back' ? 'Back' : 'Lay')} @ ${Number(b.odds).toFixed(2)}</td>
      <td class="nowrap">${money(b.stake)}</td><td>${statusBadge(b.status)}</td>
      <td class="nowrap ${b.pl > 0 ? 'val-green' : b.pl < 0 ? 'val-red' : ''}">${b.pl == null ? '—' : money(b.pl)}</td></tr>`).join('') : '<tr><td colspan="7" class="empty-cell small">No bets placed yet.</td></tr>';

  const body = `
    <div class="page-head">
      <div>
        <a class="back-link" href="/admin/users"><i class="material-icons">arrow_back</i>Back to Users</a>
        <h5 class="page-title">${h(u.name)} <small>@${h(u.username)}</small></h5>
        <div class="ev-subline">${roleBadge(u.role)} ${h(store.roleLabel(u.role))} <span class="dot">•</span> Parent: ${parent ? h(parent.username) : '—'} <span class="dot">•</span> ${statusBadge(u.status)}</div>
      </div>
      <div class="page-actions">
        <a class="btn btn-small waves-effect" href="/admin/statement?user=${u.id}"><i class="material-icons left">receipt_long</i>Statement</a>
        <a class="btn btn-small waves-effect" href="/admin/bets?user=${u.id}"><i class="material-icons left">receipt</i>Bets</a>
        <a class="btn btn-small waves-effect" href="/admin/profit-loss?user=${u.id}"><i class="material-icons left">trending_up</i>P/L</a>
      </div>
    </div>
    <div class="row stat-row">
      <div class="col s6 l3">${statBox('Balance', money(u.balance), 'Available funds')}</div>
      <div class="col s6 l3">${statBox('Exposure', money(exp), 'Open matched bets')}</div>
      <div class="col s6 l3">${statBox('Settled P/L', money(pl), 'Lifetime', pl > 0 ? 'val-green' : pl < 0 ? 'val-red' : '')}</div>
      <div class="col s6 l3">${statBox('Credit Reference', money(u.creditRef), 'Credit limit')}</div>
    </div>
    <div class="row">
      <div class="col s12 l5">
        <div class="card"><div class="card-content">
          <div class="card-head"><h6><i class="material-icons">badge</i> Profile</h6>${canAdjust ? `<div class="head-actions"><button type="button" class="btn btn-small btn_deposit" data-user-modal="deposit" data-user="${u.id}" data-username="${h(u.username)}"><i class="material-icons left">arrow_downward</i>Deposit</button><button type="button" class="btn btn-small btn_withdraw" data-user-modal="withdraw" data-user="${u.id}" data-username="${h(u.username)}"><i class="material-icons left">arrow_upward</i>Withdraw</button></div>` : ''}</div>
          <table class="kv-table">
            <tr><th>Username</th><td>${h(u.username)}</td></tr>
            <tr><th>Full Name</th><td>${h(u.name)}</td></tr>
            <tr><th>Role</th><td>${h(store.roleLabel(u.role))}</td></tr>
            <tr><th>Parent</th><td>${parent ? `<a href="/admin/user/${parent.id}">${h(parent.username)}</a>` : '—'}</td></tr>
            <tr><th>Phone</th><td>${h(u.phone || '—')}</td></tr>
            <tr><th>City</th><td>${h(u.city || '—')}</td></tr>
            <tr><th>Joined</th><td>${fmtDate(u.createdAt, false)}</td></tr>
            <tr><th>Status</th><td>${statusBadge(u.status)}</td></tr>
            ${related.length > 1 ? `<tr><th>Sub-users</th><td>${related.length - 1} (${related.filter((x) => x.id !== u.id).map((x) => `<a href="/admin/user/${x.id}">${h(x.username)}</a>`).join(', ')})</td></tr>` : ''}
          </table>
        </div></div>
        <div class="card form-ui"><div class="card-content">
          <h4>Reset Password</h4>
          <form data-api-form="/admin/api/users/${u.id}/password" data-reload="false">
            ${field('New Password', input('password', '', 'placeholder="Min 4 characters" autocomplete="new-password" required'))}
            <div class="form-actions"><button type="submit" class="btn waves-effect"><i class="material-icons left">lock_reset</i>Update Password</button></div>
          </form>
        </div></div>
      </div>
      <div class="col s12 l7">
        <div class="card form-ui"><div class="card-content">
          <h4>Limits &amp; Settings</h4>
          <form data-api-form="/admin/api/users/${u.id}/settings" data-reload="false">
            <div class="row" style="margin-bottom:0">
              <div class="col s12 m6">${field('Full Name', input('name', u.name, ''))}</div>
              <div class="col s12 m6">${field('Status', select('status', [['active', 'Active'], ['locked', 'Locked (login blocked)']], u.status, isSelf ? 'disabled' : ''))}</div>
              <div class="col s12 m6">${field('Phone', input('phone', u.phone || '', ''))}</div>
              <div class="col s12 m6">${field('City', input('city', u.city || '', ''))}</div>
              <div class="col s12 m6">${field('Credit Reference (₹)', numInput('creditRef', u.creditRef || 0, 'min="0" step="1"'))}</div>
            </div>
            <div class="form-subhead">Betting Limits</div>
            <div class="row" style="margin-bottom:0">
              <div class="col s6 m4">${field('Min Bet (₹)', numInput('minBet', L.minBet || 100, 'min="0"'))}</div>
              <div class="col s6 m4">${field('Max Bet (₹)', numInput('maxBet', L.maxBet || 0, 'min="0"'))}</div>
              <div class="col s6 m4">${field('Max Profit (₹)', numInput('maxProfit', L.maxProfit || 0, 'min="0"'))}</div>
              <div class="col s6 m4">${field('Match Odds Max Stake', numInput('matchOddsMax', L.matchOddsMax || 0, 'min="0"'))}</div>
              <div class="col s6 m4">${field('Bookmaker Max Stake', numInput('bookmakerMax', L.bookmakerMax || 0, 'min="0"'))}</div>
              <div class="col s6 m4">${field('Fancy Max Stake', numInput('fancyMax', L.fancyMax || 0, 'min="0"'))}</div>
            </div>
            <div class="form-subhead">Share / Commission (%)</div>
            <div class="row" style="margin-bottom:0">
              <div class="col s6 m3">${field('Match Odds', numInput('matchOdds', S.matchOdds != null ? S.matchOdds : 0, 'min="0" max="100"'))}</div>
              <div class="col s6 m3">${field('Bookmaker', numInput('bookmaker', S.bookmaker != null ? S.bookmaker : 0, 'min="0" max="100"'))}</div>
              <div class="col s6 m3">${field('Fancy', numInput('fancy', S.fancy != null ? S.fancy : 0, 'min="0" max="100"'))}</div>
              <div class="col s6 m3">${field('Casino', numInput('casino', S.casino != null ? S.casino : 0, 'min="0" max="100"'))}</div>
            </div>
            <div class="form-actions"><button type="submit" class="btn waves-effect"><i class="material-icons left">save</i>Save Settings</button></div>
          </form>
        </div></div>
      </div>
    </div>
    <div class="row">
      <div class="col s12 l7">
        <div class="card"><div class="card-content">
          <div class="card-head"><h6><i class="material-icons">receipt_long</i> Recent Account Statement</h6><a class="mini-chips" href="/admin/statement?user=${u.id}">View full statement</a></div>
          <div class="table-responsive"><table class="table-ui adm-mini-table">
            <thead><tr><th>Date</th><th>Description</th><th>Credit</th><th>Debit</th><th>Balance</th></tr></thead>
            <tbody>${ledgerRows}</tbody>
          </table></div>
        </div></div>
      </div>
      <div class="col s12 l5">
        <div class="card"><div class="card-content">
          <div class="card-head"><h6><i class="material-icons">history</i> Recent Bets</h6><a class="mini-chips" href="/admin/bets?user=${u.id}">All bets</a></div>
          <div class="table-responsive"><table class="table-ui adm-mini-table">
            <thead><tr><th>Date</th><th>Event</th><th>Bet</th><th>Stake</th><th>Status</th><th>P/L</th></tr></thead>
            <tbody>${betRows}</tbody>
          </table></div>
        </div></div>
      </div>
    </div>`;
  return ui.layout({ title: u.username, csrf, actor, active: 'user-settings', body, state });
}

// ------------------------------------------------------------- STATEMENT
function statementPage({ actor, csrf, query, state }) {
  const users = store.visibleUsers(actor);
  let targetId = Number(query.user) || 0;
  if (!users.some((u) => u.id === targetId)) {
    const fallback = users.find((u) => u.role === 'client' && u.id !== actor.id) || users.find((u) => u.id !== actor.id) || users[0];
    targetId = fallback ? fallback.id : actor.id;
  }
  const target = store.getUser(targetId);
  const today = new Date();
  const fromStr = query.from || fmtDateInput(new Date(today.getTime() - 29 * DAY));
  const toStr = query.to || fmtDateInput(today);
  let fromMs = istDayStart(fromStr);
  let toMs = istDayEnd(toStr);
  if (fromMs && toMs && fromMs > toMs) { const t = fromMs; fromMs = istDayStart(toStr); toMs = istDayEnd(fromStr); }
  const st = store.statement(target.id, fromMs, toMs);
  const uOpts = users.map((u) => [u.id, `${u.username} — ${u.name} (${store.roleLabel(u.role)}) · ${money(u.balance)}`]);
  const preset = (label, f, t) => `<a class="preset-link ${(fromStr === f && toStr === t) ? 'active' : ''}" href="/admin/statement?user=${target.id}&from=${f}&to=${t}">${label}</a>`;
  const yest = fmtDateInput(new Date(today.getTime() - DAY));

  const rows = st.rows.map((r, i) => `<tr>
      <td>${i + 1}</td>
      <td class="nowrap">${fmtDate(r.date)}</td>
      <td>${h(r.description)}</td>
      <td class="nowrap val-green">${r.credit ? `+ ${money(r.credit)}` : '—'}</td>
      <td class="nowrap val-red">${r.debit ? `- ${money(r.debit)}` : '—'}</td>
      <td class="nowrap"><b>${money(r.balance)}</b></td>
    </tr>`).join('');

  const body = `
    ${pageHead('Account Statement', `Ledger for ${target.username}`)}
    <div class="card filter-card"><div class="card-content">
      <form method="GET" action="/admin/statement" class="filter-form">
        <div class="fld">${field('Account', select('user', uOpts, target.id))}</div>
        <div class="fld">${field('From Date', `<input type="date" name="from" value="${h(fromStr)}">`)}</div>
        <div class="fld">${field('To Date', `<input type="date" name="to" value="${h(toStr)}">`)}</div>
        <div class="fld fld-btn"><button type="submit" class="btn waves-effect"><i class="material-icons left">filter_alt</i>Apply</button></div>
      </form>
      <div class="preset-links">
        <span class="adm-muted">Quick range:</span>
        ${preset('Today', fmtDateInput(today), fmtDateInput(today))}
        ${preset('Yesterday', yest, yest)}
        ${preset('Last 7 Days', fmtDateInput(new Date(today.getTime() - 6 * DAY)), fmtDateInput(today))}
        ${preset('Last 30 Days', fmtDateInput(new Date(today.getTime() - 29 * DAY)), fmtDateInput(today))}
        <a class="preset-link" href="#" onclick="window.print();return false;"><i class="material-icons tiny">print</i> Print</a>
      </div>
    </div></div>
    <div class="row stat-row">
      <div class="col s6 l3">${statBox('Opening Balance', money(st.opening), `As on ${fmtDate(fromMs || target.createdAt, false)}`)}</div>
      <div class="col s6 l3">${statBox('Total Credit', `+${money(st.totalCredit)}`, 'Credits in period', 'val-green')}</div>
      <div class="col s6 l3">${statBox('Total Debit', `-${money(st.totalDebit)}`, 'Debits in period', 'val-red')}</div>
      <div class="col s6 l3">${statBox('Closing Balance', money(st.closing), 'Ledger balance')}</div>
    </div>
    <div class="card"><div class="card-content">
      <div class="card-head"><h6><i class="material-icons">receipt_long</i> ${h(target.name)} <span class="adm-muted">(@${h(target.username)})</span></h6><span class="mini-chips">${fmtDate(fromMs, false)} — ${fmtDate(toMs, false)}</span></div>
      <div class="table-responsive">
        <table class="ac_statement_table stripe">
          <thead><tr><th>Sr.</th><th>Date</th><th>Description</th><th>Credit</th><th>Debit</th><th>Balance</th></tr></thead>
          <tbody>
            <tr class="opening-row"><td>—</td><td class="nowrap">${fmtDate(fromMs || target.createdAt, false)}</td><td><b>Opening Balance</b></td><td>—</td><td>—</td><td class="nowrap"><b>${money(st.opening)}</b></td></tr>
            ${rows || `<tr><td colspan="6" class="empty-cell small">No transactions in the selected period.</td></tr>`}
            <tr class="closing-row"><td></td><td></td><td><b>Closing Balance</b></td><td class="nowrap val-green"><b>${money(st.totalCredit)}</b></td><td class="nowrap val-red"><b>${money(st.totalDebit)}</b></td><td class="nowrap"><b>${money(st.closing)}</b></td></tr>
          </tbody>
        </table>
      </div>
    </div></div>`;
  return ui.layout({ title: 'Account Statement', csrf, actor, active: 'statement', body, state });
}

// ------------------------------------------------------------ PROFIT / LOSS
function profitLossPage({ actor, csrf, query, state }) {
  const users = store.visibleUsers(actor);
  const today = new Date();
  const toStr = query.to || fmtDateInput(today);
  const fromStr = query.from || fmtDateInput(new Date(today.getTime() - 6 * DAY));
  let fromMs = istDayStart(fromStr);
  let toMs = istDayEnd(toStr);
  if (fromMs && toMs && fromMs > toMs) { const t = fromMs; fromMs = istDayStart(toStr); toMs = istDayEnd(fromStr); }
  let uid = Number(query.user) || 0;
  if (uid && !users.some((u) => u.id === uid)) uid = 0;
  const res = store.profitLoss(actor, { fromMs, toMs, userId: uid || null });
  const uOpts = [['', 'All users in my network'], ...users.map((u) => [u.id, `${u.username} — ${u.name} (${store.roleLabel(u.role)})`])];
  const yest = fmtDateInput(new Date(today.getTime() - DAY));
  const preset = (label, f, t) => `<a class="preset-link ${(fromStr === f && toStr === t) ? 'active' : ''}" href="/admin/profit-loss?from=${f}&to=${t}${uid ? `&user=${uid}` : ''}">${label}</a>`;

  const plusUsers = res.users.filter((u) => u.pl > 0);
  const minusUsers = res.users.filter((u) => u.pl < 0);
  const sideTable = (list, kind) => `<div class="${kind}">
      <table class="admb-table">
        <thead><tr><th colspan="4" class="fancy-side-title">${kind === 'plus-side' ? 'Plus Side — Users in Profit' : 'Minus Side — Users in Loss'}</th></tr>
        <tr><th>User</th><th>Bets</th><th>Turnover</th><th>Net P/L</th></tr></thead>
        <tbody>${list.length ? list.map((u) => `<tr><td><a href="/admin/statement?user=${u.userId}">${h(u.username)}</a><div class="event-sub">${h(u.name)}</div></td><td>${u.bets}</td><td class="nowrap">${money(u.turnover)}</td><td class="nowrap ${kind === 'plus-side' ? 'val-green' : 'val-red'}"><b>${money(u.pl)}</b></td></tr>`).join('') : `<tr><td colspan="4" class="empty-cell small">No users in this side for the selected period.</td></tr>`}</tbody>
        <tfoot><tr><td colspan="2"><b>Total (${list.length})</b></td><td><b>${money(list.reduce((s, u) => s + u.turnover, 0))}</b></td><td><b class="${kind === 'plus-side' ? 'val-green' : 'val-red'}">${money(list.reduce((s, u) => s + u.pl, 0))}</b></td></tr></tfoot>
      </table>
    </div>`;

  const eventRows = res.events.length ? res.events.map((e) => `<tr>
      <td><a href="/admin/event/${e.eventId}">${h(e.eventName)}</a></td>
      <td>${h(e.market)}</td><td>${e.bets}</td>
      <td class="nowrap">${money(e.turnover)}</td>
      <td class="nowrap ${e.pl > 0 ? 'val-green' : e.pl < 0 ? 'val-red' : ''}">${money(e.pl)}</td>
      <td class="nowrap ${e.pl > 0 ? 'val-red' : e.pl < 0 ? 'val-green' : ''}">${money(-e.pl)}</td>
    </tr>`).join('') : `<tr><td colspan="6" class="empty-cell small">No settled bets in the selected period.</td></tr>`;

  const openRows = res.open.length ? res.open.map((u) => `<tr>
      <td><a href="/admin/user/${u.userId}">${h(u.username)}</a> <span class="adm-muted">${h(u.name)}</span></td>
      <td>${u.bets}</td><td class="nowrap"><b>${money(u.exposure)}</b></td>
      <td><a class="btn btn-small waves-effect" href="/admin/bets?user=${u.userId}&tab=matched">View Bets</a></td>
    </tr>`).join('') : `<tr><td colspan="4" class="empty-cell small">No open matched bets.</td></tr>`;

  const body = `
    ${pageHead('Profit / Loss', 'Chip summary of settled bets')}
    <div class="card filter-card"><div class="card-content">
      <form method="GET" action="/admin/profit-loss" class="filter-form">
        <div class="fld">${field('User', select('user', uOpts, uid || ''))}</div>
        <div class="fld">${field('From Date', `<input type="date" name="from" value="${h(fromStr)}">`)}</div>
        <div class="fld">${field('To Date', `<input type="date" name="to" value="${h(toStr)}">`)}</div>
        <div class="fld fld-btn"><button type="submit" class="btn waves-effect"><i class="material-icons left">filter_alt</i>Apply</button></div>
      </form>
      <div class="preset-links">
        <span class="adm-muted">Quick range:</span>
        ${preset('Today', fmtDateInput(today), fmtDateInput(today))}
        ${preset('Yesterday', yest, yest)}
        ${preset('Last 7 Days', fmtDateInput(new Date(today.getTime() - 6 * DAY)), fmtDateInput(today))}
        ${preset('Last 30 Days', fmtDateInput(new Date(today.getTime() - 29 * DAY)), fmtDateInput(today))}
      </div>
    </div></div>
    <div class="row stat-row">
      <div class="col s6 l3">${statBox('Settled Bets', String(res.settledCount), `${fmtDate(fromMs, false)} — ${fmtDate(toMs, false)}`)}</div>
      <div class="col s6 l3">${statBox('Turnover', money(res.turnover), 'Total settled stakes')}</div>
      <div class="col s6 l3">${statBox('Users Net P/L', money(res.totalPL), 'Positive = users in profit', res.totalPL > 0 ? 'val-green' : res.totalPL < 0 ? 'val-red' : '')}</div>
      <div class="col s6 l3">${statBox('Admin Net', money(-res.totalPL), 'Company book P/L', -res.totalPL > 0 ? 'val-green' : -res.totalPL < 0 ? 'val-red' : '')}</div>
    </div>
    <div class="card chip-card"><div class="card-content">
      <div class="card-head"><h6><i class="material-icons">donut_small</i> Chip Summary</h6><span class="mini-chips">Plus ${money(res.plusTotal)} · Minus ${money(res.minusTotal)}</span></div>
      <div class="chip-summery row">
        <div class="col s12 l6">${sideTable(plusUsers, 'plus-side')}</div>
        <div class="col s12 l6">${sideTable(minusUsers, 'minus-side')}</div>
      </div>
    </div></div>
    <div class="row">
      <div class="col s12 l7">
        <div class="card"><div class="card-content">
          <div class="card-head"><h6><i class="materials-icons">insights</i><i class="material-icons">insights</i> Event &amp; Market Breakdown</h6></div>
          <div class="table-responsive"><table class="table-ui adm-mini-table">
            <thead><tr><th>Event</th><th>Market</th><th>Bets</th><th>Turnover</th><th>User P/L</th><th>Admin P/L</th></tr></thead>
            <tbody>${eventRows}</tbody>
          </table></div>
        </div></div>
      </div>
      <div class="col s12 l5">
        <div class="card"><div class="card-content">
          <div class="card-head"><h6><i class="material-icons">pending_actions</i> Open Exposure (Matched)</h6></div>
          <div class="table-responsive"><table class="table-ui adm-mini-table">
            <thead><tr><th>User</th><th>Open Bets</th><th>Exposure</th><th></th></tr></thead>
            <tbody>${openRows}</tbody>
          </table></div>
        </div></div>
      </div>
    </div>`;
  return ui.layout({ title: 'Profit / Loss', csrf, actor, active: 'profit-loss', body, state });
}

// -------------------------------------------------------------------- BETS
function betsPage({ actor, csrf, query, state }) {
  const users = store.visibleUsers(actor);
  const scopeIds = new Set(users.map((u) => u.id));
  const uid = Number(query.user) || 0;
  const q = String(query.q || '').trim().toLowerCase();
  const tab = ['matched', 'unmatched', 'fancy', 'deleted', 'all'].includes(query.tab) ? query.tab : 'matched';

  let mine = state.bets.filter((b) => scopeIds.has(b.userId));
  if (uid) mine = mine.filter((b) => b.userId === uid);
  if (q) mine = mine.filter((b) => `${b.eventName} ${b.runner || ''} ${b.fancyName || ''} ${b.market} ${(store.getUser(b.userId) || {}).username || ''}`.toLowerCase().includes(q));

  const matchTab = (b, t) => {
    if (t === 'matched') return b.status === 'matched' && b.market !== 'Fancy';
    if (t === 'unmatched') return b.status === 'unmatched' && b.market !== 'Fancy';
    if (t === 'fancy') return b.market === 'Fancy' && b.status !== 'deleted';
    if (t === 'deleted') return b.status === 'deleted';
    return true;
  };
  const tabCounts = { matched: 0, unmatched: 0, fancy: 0, deleted: 0, all: 0 };
  mine.forEach((b) => { ['matched', 'unmatched', 'fancy', 'deleted', 'all'].forEach((t) => { if (matchTab(b, t)) tabCounts[t] += 1; }); });

  const list = mine.filter((b) => matchTab(b, tab)).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const shown = list.slice(0, 150);

  const rows = shown.length ? shown.map((b, i) => {
    const u = store.getUser(b.userId);
    const isFancy = b.market === 'Fancy';
    const selection = isFancy ? `${h(b.fancyName || 'Fancy')}<div class="event-sub">${h(b.runner)}</div>` : h(b.runner);
    const actions = [
      isFancy ? `<button type="button" class="btn btn-small btn_fancy" data-position="${b.eventId}|${h(b.fancyId)}" title="Fancy Run Position"><i class="material-icons">stacked_bar_chart</i> Position</button>` : '',
      b.status === 'unmatched' ? `<button type="button" class="btn btn-small btn-red" data-post="/admin/api/bets/${b.id}/cancel" data-confirm="Cancel this unmatched bet of ${h(u ? u.username : '')}?" title="Cancel Bet"><i class="material-icons">close</i></button>` : '',
      b.eventId ? `<a class="btn btn-small btn-grey" href="/admin/event/${b.eventId}" title="Open Event"><i class="material-icons">open_in_new</i></a>` : '',
    ].filter(Boolean).join('');
    return `<tr class="${b.type === 'back' ? 'back' : 'lay'}">
      <td>${i + 1}</td>
      <td class="nowrap"><a class="user-link" href="/admin/user/${b.userId}">${h(u ? u.username : `#${b.userId}`)}</a><div class="event-sub">${h(u ? u.name : '')}</div></td>
      <td>${h(b.eventName)}<div class="event-sub">${h(b.competition || '')}</div></td>
      <td>${isFancy ? 'Fancy' : h(b.market)}</td>
      <td>${selection}</td>
      <td><span class="type-pill ${b.type}">${h(b.type === 'back' ? 'Back' : 'Lay')}</span></td>
      <td>${Number(b.odds).toFixed(2)}</td>
      <td class="nowrap">${money(b.stake)}</td>
      <td class="nowrap">${money(b.exposure || 0)}</td>
      <td class="nowrap ${b.pl > 0 ? 'val-green' : b.pl < 0 ? 'val-red' : ''}">${b.pl == null ? '—' : money(b.pl)}</td>
      <td>${statusBadge(b.status)}</td>
      <td class="nowrap">${fmtDate(b.createdAt)}</td>
      <td class="td-actions nowrap">${actions || '<span class="adm-muted">—</span>'}</td>
    </tr>`;
  }).join('') : `<tr><td colspan="13" class="empty-cell"><i class="material-icons">receipt_long</i><div>No ${h(tab)} bets found for the selected filters.</div></td></tr>`;

  const uOpts = [['', 'All users in my network'], ...users.map((u) => [u.id, `${u.username} — ${u.name}`])];
  const tabHref = (t) => `/admin/bets?tab=${t}${uid ? `&user=${uid}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}${query.event ? `&event=${encodeURIComponent(query.event)}` : ''}`;
  const tabHtml = tabs([
    { href: tabHref('matched'), label: 'Matched Bets', active: tab === 'matched', count: tabCounts.matched },
    { href: tabHref('unmatched'), label: 'Unmatched Bets', active: tab === 'unmatched', count: tabCounts.unmatched },
    { href: tabHref('fancy'), label: 'Fancy Bets', active: tab === 'fancy', count: tabCounts.fancy },
    { href: tabHref('deleted'), label: 'Deleted Bets', active: tab === 'deleted', count: tabCounts.deleted },
    { href: tabHref('all'), label: 'All Bets', active: tab === 'all', count: tabCounts.all },
  ]);

  const body = `
    ${pageHead('Bets', 'Matched, unmatched, fancy and deleted bets')}
    <div class="card"><div class="card-content">
      ${tabHtml}
      <div class="table-tools">
        <form method="GET" action="/admin/bets" class="table-search">
          <input type="hidden" name="tab" value="${h(tab)}">
          ${query.event ? `<input type="hidden" name="event" value="${h(query.event)}">` : ''}
          <div class="fld-inline">${select('user', uOpts, uid || '')}</div>
          <div class="search-box"><i class="material-icons">search</i><input type="text" name="q" value="${h(query.q || '')}" placeholder="Search event, runner, user"></div>
          <button class="btn btn-small waves-effect" type="submit">Filter</button>
          ${query.event ? `<span class="status-badge sb-blue">Event #${h(query.event)}</span> <a class="preset-link" href="/admin/bets?tab=${h(tab)}">Clear event</a>` : ''}
        </form>
        <span class="adm-muted">${list.length} bet${list.length === 1 ? '' : 's'}${list.length > shown.length ? ` (showing latest ${shown.length})` : ''}</span>
      </div>
      <div class="table-responsive" id="bets">
        <table class="bet_list_table adm-bets-table">
          <thead><tr><th>#</th><th>User</th><th>Event</th><th>Market</th><th>Selection</th><th>Type</th><th>Odds</th><th>Stake</th><th>Exposure</th><th>P/L</th><th>Status</th><th>Placed At</th><th>Actions</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div></div>
    <div id="fancy_run_position_modal" class="modal adm-modal modal-lg">
      <div class="modal-content" id="frp_content">
        <div class="center" style="padding:30px"><div class="preloader-wrapper active"><div class="spinner-layer spinner-blue-only"><div class="circle-clipper left"><div class="circle"></div></div><div class="gap-patch"><div class="circle"></div></div><div class="circle-clipper right"><div class="circle"></div></div></div></div></div>
      </div>
      <div class="modal-footer" style="background:none"><a href="#!" class="modal-close btn-flat">Close</a></div>
    </div>`;
  return ui.layout({ title: 'Bets', csrf, actor, active: `bets-${tab === 'all' ? 'matched' : tab}`, body, state });
}

// ------------------------------------------------------------------ CASINO
function casinoPage({ actor, csrf, query, state }) {
  const tab = query.tab === 'results' ? 'results' : 'games';
  const results = state.casinoResults;
  const latestByGame = {};
  results.forEach((r) => { if (!latestByGame[r.gameId]) latestByGame[r.gameId] = r; });

  const tabHtml = tabs([
    { href: '/admin/casino', label: 'Casino Games', active: tab === 'games', count: state.casinoGames.length },
    { href: '/admin/casino?tab=results', label: 'Live Results', active: tab === 'results', count: results.length },
  ]);

  let content;
  if (tab === 'games') {
    const rows = state.casinoGames.map((g) => {
      const last = latestByGame[g.id];
      return `<tr>
        <td><b>${h(g.name)}</b><div class="event-sub">Casino ID ${g.id}</div></td>
        <td>${h(g.provider)}</td>
        <td class="nowrap">${money(g.minBet)}</td>
        <td class="nowrap">${money(g.maxBet)}</td>
        <td>${statusBadge(g.status === 'active' ? 'active' : 'locked').replace('Active', 'Active').replace('Locked', 'Disabled')}</td>
        <td>${last ? `<span class="type-pill ${last.result.toLowerCase().includes('no') ? 'lay' : 'back'}">${h(last.result)}</span><div class="event-sub">${fmtDate(last.declaredAt)}</div>` : '<span class="adm-muted">No result yet</span>'}</td>
        <td class="td-actions nowrap">
          <button type="button" class="btn btn-small btn_fancy" data-casino-result="${g.id}" data-game="${h(g.name)}" title="Declare Result"><i class="material-icons">flag</i> Set Result</button>
          ${sw(`data-toggle="/admin/api/casino/${g.id}/toggle"`, g.status === 'active')}
        </td>
      </tr>`;
    }).join('');
    content = `<div class="card"><div class="card-content">
      <div class="card-head"><h6><i class="material-icons">casino</i> Casino Games</h6><button type="button" class="btn btn-small waves-effect" data-casino-result="${state.casinoGames[0].id}" data-game="${h(state.casinoGames[0].name)}"><i class="material-icons left">flag</i>Declare Result</button></div>
      <div class="table-responsive"><table class="table-ui adm-mini-table">
        <thead><tr><th>Game</th><th>Provider</th><th>Min Bet</th><th>Max Bet</th><th>Status</th><th>Last Result</th><th>Actions</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
    </div></div>`;
  } else {
    const rows = results.map((r) => `<tr>
      <td class="nowrap">${h(r.roundId)}</td><td><b>${h(r.game)}</b></td>
      <td><span class="type-pill back">${h(r.result)}</span></td>
      <td class="nowrap">${fmtDate(r.declaredAt)}</td><td>${h(r.declaredBy || 'admin')}</td>
    </tr>`).join('');
    content = `<div class="card"><div class="card-content">
      <div class="card-head"><h6><i class="material-icons">history</i> Declared Results</h6><span class="mini-chips">Latest ${results.length} rounds</span></div>
      <div class="table-responsive"><table class="table-ui adm-mini-table">
        <thead><tr><th>Round ID</th><th>Game</th><th>Result</th><th>Declared At</th><th>Declared By</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5" class="empty-cell small">No results declared yet.</td></tr>'}</tbody>
      </table></div>
    </div></div>`;
  }

  const body = `
    ${pageHead('Casino', 'Games, status and manual result declaration')}
    <div class="card"><div class="card-content">
      ${tabHtml}
      <div class="casino-content">${content.replace('<div class="card"><div class="card-content">', '<div class="casino-inner">').replace(/<\/div><\/div>$/, '</div>')}</div>
    </div></div>
    <div id="casino_result_modal" class="modal adm-modal">
      <div class="modal-content">
        <h4>Declare Casino Result</h4>
        <p class="adm-muted" id="crm_desc">Enter the winning result for this round.</p>
        <form data-api-form="/admin/api/casino/result" data-reload="false" id="casino_result_form">
          <input type="hidden" name="gameId" id="crm_game">
          <div class="field"><label>Result</label><input type="text" name="result" id="crm_result" placeholder="e.g. A, B, Dragon, Tiger, Andar, Bahar, Red 19" required></div>
          <div class="modal-footer" style="padding:10px 0 0;background:none">
            <a href="#!" class="modal-close btn-flat">Cancel</a>
            <button type="submit" class="btn waves-effect"><i class="material-icons left">flag</i>Declare Result</button>
          </div>
        </form>
      </div>
    </div>`;
  return ui.layout({ title: 'Casino', csrf, actor, active: 'casino', body, state });
}

// ------------------------------------------------------------ TRANSACTIONS
function transactionsPage({ actor, csrf, query, state }) {
  const users = store.visibleUsers(actor);
  const scopeIds = new Set(users.map((u) => u.id));
  const type = ['deposit', 'withdraw', 'all'].includes(query.type) ? query.type : 'all';
  const statusF = ['pending', 'approved', 'rejected'].includes(query.status) ? query.status : '';
  let list = state.transactions.filter((t) => scopeIds.has(t.userId));
  if (type !== 'all') list = list.filter((t) => t.type === type);
  if (statusF) list = list.filter((t) => t.status === statusF);
  list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const scopedAll = state.transactions.filter((t) => scopeIds.has(t.userId));
  const pendDep = scopedAll.filter((t) => t.type === 'deposit' && t.status === 'pending');
  const pendWdr = scopedAll.filter((t) => t.type === 'withdraw' && t.status === 'pending');
  const doneCount = scopedAll.filter((t) => t.status !== 'pending').length;

  const rows = list.length ? list.map((t) => {
    const u = store.getUser(t.userId);
    const actions = t.status === 'pending' && store.inScope(actor, t.userId)
      ? `<button type="button" class="btn btn-small btn-green" data-post="/admin/api/transactions/${t.id}/approve" data-confirm="Approve ${h(t.type)} of ${money(t.amount)} for ${h(u ? u.username : '')}?"><i class="material-icons">check</i> Approve</button>
         <button type="button" class="btn btn-small btn-red" data-post="/admin/api/transactions/${t.id}/reject" data-confirm="Reject ${h(t.type)} of ${money(t.amount)} for ${h(u ? u.username : '')}?"><i class="material-icons">close</i> Reject</button>`
      : (t.processedAt ? `<span class="adm-muted">${fmtDate(t.processedAt)}${t.processedBy ? ` by ${h(t.processedBy)}` : ''}</span>` : '—');
    return `<tr>
      <td class="nowrap">${fmtDate(t.createdAt)}<div class="event-sub">#${t.id}</div></td>
      <td class="nowrap"><a class="user-link" href="/admin/user/${t.userId}">${h(u ? u.username : `#${t.userId}`)}</a><div class="event-sub">${h(u ? u.name : '')}</div></td>
      <td><span class="type-pill ${t.type === 'deposit' ? 'back' : 'lay'}">${h(t.type === 'deposit' ? 'Deposit' : 'Withdraw')}</span></td>
      <td class="nowrap"><b>${money(t.amount)}</b></td>
      <td>${h(t.method || '—')}<div class="event-sub">${h(t.ref || '')}</div></td>
      <td>${h(t.note || '—')}</td>
      <td>${statusBadge(t.status)}</td>
      <td class="td-actions nowrap">${actions}</td>
    </tr>`;
  }).join('') : `<tr><td colspan="8" class="empty-cell"><i class="material-icons">swap_horiz</i><div>No ${h(type === 'all' ? '' : type)} requests found.</div></td></tr>`;

  const tabHref = (t, s = '') => `/admin/transactions?type=${t}${s ? `&status=${s}` : ''}`;
  const tabHtml = tabs([
    { href: tabHref('deposit', statusF), label: 'Deposit Requests', active: type === 'deposit', count: scopedAll.filter((t) => t.type === 'deposit').length },
    { href: tabHref('withdraw', statusF), label: 'Withdraw Requests', active: type === 'withdraw', count: scopedAll.filter((t) => t.type === 'withdraw').length },
    { href: tabHref('all', statusF), label: 'All Transactions', active: type === 'all', count: scopedAll.length },
  ]);

  const body = `
    ${pageHead('Transactions', 'Deposit and withdrawal requests')}
    <div class="row stat-row">
      <div class="col s12 m4">${statBox('Pending Deposits', money(pendDep.reduce((s, t) => s + t.amount, 0)), `${pendDep.length} request${pendDep.length === 1 ? '' : 's'} waiting`, 'val-green')}</div>
      <div class="col s12 m4">${statBox('Pending Withdrawals', money(pendWdr.reduce((s, t) => s + t.amount, 0)), `${pendWdr.length} request${pendWdr.length === 1 ? '' : 's'} waiting`, 'val-red')}</div>
      <div class="col s12 m4">${statBox('Processed Requests', String(doneCount), 'Approved or rejected')}</div>
    </div>
    <div class="card"><div class="card-content">
      ${tabHtml}
      <div class="table-tools">
        <div class="preset-links" style="margin:0">
          <span class="adm-muted">Status:</span>
          <a class="preset-link ${!statusF ? 'active' : ''}" href="${tabHref(type)}">All</a>
          <a class="preset-link ${statusF === 'pending' ? 'active' : ''}" href="${tabHref(type, 'pending')}">Pending</a>
          <a class="preset-link ${statusF === 'approved' ? 'active' : ''}" href="${tabHref(type, 'approved')}">Approved</a>
          <a class="preset-link ${statusF === 'rejected' ? 'active' : ''}" href="${tabHref(type, 'rejected')}">Rejected</a>
        </div>
        <a class="btn btn-small waves-effect" href="/admin/users"><i class="material-icons left">add</i>Manual Deposit / Withdraw from Users</a>
      </div>
      <div class="table-responsive"><table class="table-ui adm-mini-table">
        <thead><tr><th>Requested At</th><th>User</th><th>Type</th><th>Amount</th><th>Method / Ref</th><th>Note</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
    </div></div>`;
  return ui.layout({ title: 'Transactions', csrf, actor, active: `tx-${type}`, body, state });
}

// ----------------------------------------------------------------- NOTICES
function noticesPage({ actor, csrf, state }) {
  const rows = state.notices.map((n) => `<tr>
      <td>${n.active ? `<span class="type-pill back">Active</span>` : `<span class="type-pill lay">Hidden</span>`}</td>
      <td>${h(n.text)}</td>
      <td class="nowrap">${fmtDate(n.createdAt)}</td>
      <td class="td-actions nowrap">
        ${sw(`data-toggle="/admin/api/notices/${n.id}/toggle"`, n.active)}
        <button type="button" class="btn btn-small btn-red" data-post="/admin/api/notices/${n.id}/delete" data-confirm="Delete this notice?"><i class="material-icons">delete</i></button>
      </td>
    </tr>`).join('');
  const body = `
    ${pageHead('Notice Board', 'Scrolling messages shown to users')}
    <div class="row">
      <div class="col s12 l5">
        <div class="card form-ui"><div class="card-content">
          <h4>Add Notice</h4>
          <form data-api-form="/admin/api/notices">
            <div class="field"><label>Notice Message</label><textarea name="text" rows="4" placeholder="Type the notice text..." required></textarea></div>
            <div class="form-actions"><button type="submit" class="btn waves-effect"><i class="material-icons left">add_alert</i>Add Notice</button></div>
          </form>
          <p class="adm-muted" style="margin:10px 0 0">Active notices are combined with the marquee text configured under <a href="/admin/settings">Settings</a>.</p>
        </div></div>
      </div>
      <div class="col s12 l7">
        <div class="card"><div class="card-content">
          <div class="card-head"><h6><i class="material-icons">campaign</i> Notices</h6><span class="mini-chips">${state.notices.filter((n) => n.active).length} active</span></div>
          <div class="table-responsive"><table class="table-ui adm-mini-table">
            <thead><tr><th>Status</th><th>Message</th><th>Created</th><th>Actions</th></tr></thead>
            <tbody>${rows || '<tr><td colspan="4" class="empty-cell small">No notices yet.</td></tr>'}</tbody>
          </table></div>
        </div></div>
      </div>
    </div>`;
  return ui.layout({ title: 'Notice Board', csrf, actor, active: 'notices', body, state });
}

// ---------------------------------------------------------------- SETTINGS
function settingsPage({ actor, csrf, state }) {
  const s = state.settings;
  const body = `
    ${pageHead('Settings', 'Site, limits and betting controls', `<a class="btn waves-effect adm-btn-download" href="/admin/api/export-sql"><i class="material-icons left">download</i>Download SQL Dump</a>`)}
    <div class="card form-ui"><div class="card-content">
      <form data-api-form="/admin/api/settings" data-reload="false">
        <h4>Site Settings</h4>
        <div class="row" style="margin-bottom:0">
          <div class="col s12 m6">${field('Site Name', input('siteName', s.siteName, ''))}</div>
          <div class="col s12 m6">${field('WhatsApp Link', input('whatsapp', s.whatsapp, ''))}</div>
          <div class="col s12 m6">${field('APK Download URL', input('apkUrl', s.apkUrl, ''))}</div>
        </div>
        <div class="field"><label>Marquee / General Message</label><textarea name="marquee" rows="3">${h(s.marquee)}</textarea></div>
        <div class="form-subhead">Betting Limits</div>
        <div class="row" style="margin-bottom:0">
          <div class="col s6 m4 l2">${field('Min Bet (₹)', numInput('minBet', s.minBet, 'min="0"'))}</div>
          <div class="col s6 m4 l2">${field('Max Bet (₹)', numInput('maxBet', s.maxBet, 'min="0"'))}</div>
          <div class="col s6 m4 l2">${field('Max Profit (₹)', numInput('maxProfit', s.maxProfit, 'min="0"'))}</div>
          <div class="col s6 m4 l3">${field('Max Market Exposure (₹)', numInput('maxMarketExposure', s.maxMarketExposure, 'min="0"'))}</div>
          <div class="col s6 m4 l3">${field('Max Fancy Profit (₹)', numInput('maxFancyProfit', s.maxFancyProfit, 'min="0"'))}</div>
          <div class="col s6 m4 l2">${field('Min Odds Limit', numInput('oddsLimit', s.oddsLimit, 'min="1" step="0.01"'))}</div>
          <div class="col s6 m4 l2">${field('Bet Delay (sec)', numInput('betDelay', s.betDelay, 'min="0" step="1"'))}</div>
        </div>
        <div class="form-subhead">Feature Controls</div>
        <div class="row" style="margin-bottom:0">
          <div class="col s12 m6 l4">${checkboxField('bettingEnabled', s.bettingEnabled, 'Betting Enabled')}</div>
          <div class="col s12 m6 l4">${checkboxField('casinoEnabled', s.casinoEnabled, 'Casino Enabled')}</div>
          <div class="col s12 m6 l4">${checkboxField('signupEnabled', s.signupEnabled, 'Signup Enabled')}</div>
          <div class="col s12 m6 l4">${checkboxField('demoEnabled', s.demoEnabled, 'Demo Login Enabled')}</div>
          <div class="col s12 m6 l4">${checkboxField('popupEnabled', s.popupEnabled, 'Popup Banner Enabled')}</div>
        </div>
        <div class="form-actions"><button type="submit" class="btn waves-effect"><i class="material-icons left">save</i>Save Settings</button></div>
      </form>
    </div></div>
    <div class="card help-card"><div class="card-content">
      <h6>Database &amp; SQL</h6>
      <ul class="help-list">
        <li>All admin data (users, bets, ledger, transactions, notices, odds overrides, settings) is stored in a SQL database.</li>
        <li>On Railway the database file lives on a persistent volume (<code>ADMIN_DB_FILE</code>), so redeploys and restarts do not reset your data.</li>
        <li><strong>Download SQL Dump</strong> gives a ready-to-import MySQL / MariaDB file with the full schema and current data. A copy is also in the repo at <code>sql/winbuzz_admin.mysql.sql</code>.</li>
      </ul>
    </div></div>`;
  return ui.layout({ title: 'Settings', csrf, actor, active: 'settings', body, state });
}

// ---------------------------------------------------------------- PASSWORD
function passwordPage({ actor, csrf, state }) {
  const body = `
    ${pageHead('Change Password', `Signed in as ${actor.username}`)}
    <div class="row">
      <div class="col s12 l6">
        <div class="card form-ui"><div class="card-content">
          <h4>Update Your Password</h4>
          <form data-api-form="/admin/api/password" data-reload="false">
            <div class="field"><label>Current Password</label><input type="password" name="current" autocomplete="current-password" required></div>
            <div class="field"><label>New Password</label><input type="password" name="password" autocomplete="new-password" placeholder="Min 4 characters" required></div>
            <div class="field"><label>Confirm New Password</label><input type="password" name="confirm" autocomplete="new-password" required></div>
            <div class="form-actions"><button type="submit" class="btn waves-effect"><i class="material-icons left">lock</i>Update Password</button></div>
          </form>
        </div></div>
      </div>
      <div class="col s12 l6">
        <div class="card help-card"><div class="card-content">
          <h6>Password Rules</h6>
          <ul class="help-list">
            <li>Minimum 4 characters.</li>
            <li>Use a mix of letters and numbers.</li>
            <li>Changing the password keeps you signed in on this device.</li>
            <li>Use the Reset Password form on a user's page to reset a client's or master's password.</li>
          </ul>
        </div></div>
      </div>
    </div>`;
  return ui.layout({ title: 'Change Password', csrf, actor, active: 'password', body, state });
}

module.exports = {
  usersPage, userNewPage, userSettingsPage, statementPage, profitLossPage, betsPage,
  casinoPage, transactionsPage, noticesPage, settingsPage, passwordPage,
};
