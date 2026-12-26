// Shared HTML helpers, layout and small UI components for the admin panel.
const store = require('./store');

function h(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function money(n) {
  const num = Number(n || 0);
  const sign = num < 0 ? '-' : '';
  return `${sign}₹${Math.abs(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function num(n, digits = 2) {
  return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
function fmtDate(value, withTime = true) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const opts = { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' };
  if (withTime) { opts.hour = '2-digit'; opts.minute = '2-digit'; opts.hour12 = true; }
  return d.toLocaleString('en-IN', opts).replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
}
function fmtDateInput(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  // IST calendar date (YYYY-MM-DD)
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
  const get = (t) => (parts.find((p) => p.type === t) || {}).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
// Parse YYYY-MM-DD as IST day boundaries.
function istDayStart(dateStr) {
  if (!dateStr) return null;
  const d = new Date(`${dateStr}T00:00:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}
function istDayEnd(dateStr) {
  if (!dateStr) return null;
  const d = new Date(`${dateStr}T23:59:59.999+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}
function withMsg(url, msg, mtype = 'green') {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}msg=${encodeURIComponent(msg)}&mtype=${encodeURIComponent(mtype)}`;
}
function roleBadge(role) {
  return `<span class="badge ${store.badgeClass(role)}">${h(store.ROLE_SHORT[role] || role)}</span>`;
}
function statusBadge(status) {
  const map = {
    active: ['Active', 'sb-green'], locked: ['Locked', 'sb-red'], approved: ['Approved', 'sb-green'],
    pending: ['Pending', 'sb-amber'], rejected: ['Rejected', 'sb-red'], settled: ['Settled', 'sb-blue'],
    matched: ['Matched', 'sb-green'], unmatched: ['Unmatched', 'sb-amber'], deleted: ['Deleted', 'sb-grey'],
    inplay: ['In-Play', 'sb-green'], upcoming: ['Upcoming', 'sb-blue'],
  };
  const [label, cls] = map[status] || [status, 'sb-grey'];
  return `<span class="status-badge ${cls}">${h(label)}</span>`;
}
function sw(attrs, checked) {
  return `<label class="switch adm-switch"><input type="checkbox" ${attrs} ${checked ? 'checked' : ''}><span class="lever"></span></label>`;
}
function field(label, inputHtml, cls = '') {
  return `<div class="field ${cls}"><label>${h(label)}</label>${inputHtml}</div>`;
}
function input(name, value, attrs = '') {
  return `<input type="text" name="${h(name)}" value="${h(value == null ? '' : value)}" ${attrs}>`;
}
function numInput(name, value, attrs = '') {
  return `<input type="number" step="any" name="${h(name)}" value="${h(value == null ? '' : value)}" ${attrs}>`;
}
function select(name, options, selected, attrs = '') {
  const opts = options.map(([val, label]) => `<option value="${h(val)}" ${String(val) === String(selected) ? 'selected' : ''}>${h(label)}</option>`).join('');
  return `<select name="${h(name)}" ${attrs}>${opts}</select>`;
}
function checkboxField(name, checked, label) {
  return `<div class="field check-field"><label class="adm-check"><input type="checkbox" name="${h(name)}" ${checked ? 'checked' : ''}><span>${h(label)}</span></label></div>`;
}
function csrfField(csrf) {
  return `<input type="hidden" name="_token" value="${h(csrf)}">`;
}

// ----------------------------------------------------------------- layout
const MENU = [
  { type: 'link', key: 'dashboard', href: '/admin/dashboard', icon: 'dashboard', label: 'Dashboard' },
  {
    type: 'group', label: 'Users', icon: 'people', keys: ['users', 'user-new', 'user-settings'],
    children: [
      ['/admin/users', 'All Users', 'users'],
      ['/admin/users/new', 'Add User', 'user-new'],
      ['/admin/statement', 'Account Statement', 'statement'],
      ['/admin/profit-loss', 'Profit / Loss', 'profit-loss'],
    ],
  },
  {
    type: 'group', label: 'Events & Casino', icon: 'sports_cricket', keys: ['dashboard', 'event', 'casino'],
    children: [
      ['/admin/dashboard', 'All Events', 'dashboard'],
      ['/admin/casino', 'Casino Games', 'casino'],
    ],
  },
  {
    type: 'group', label: 'Bets', icon: 'receipt_long', keys: ['bets'],
    children: [
      ['/admin/bets?tab=matched', 'Matched Bets', 'bets-matched'],
      ['/admin/bets?tab=unmatched', 'Unmatched Bets', 'bets-unmatched'],
      ['/admin/bets?tab=fancy', 'Fancy Bets', 'bets-fancy'],
      ['/admin/bets?tab=deleted', 'Deleted Bets', 'bets-deleted'],
    ],
  },
  {
    type: 'group', label: 'Transactions', icon: 'account_balance_wallet', keys: ['transactions'],
    children: [
      ['/admin/transactions?type=deposit', 'Deposit Requests', 'tx-deposit'],
      ['/admin/transactions?type=withdraw', 'Withdraw Requests', 'tx-withdraw'],
      ['/admin/transactions?type=all', 'All Transactions', 'tx-all'],
    ],
  },
  {
    type: 'group', label: 'System', icon: 'settings', keys: ['notices', 'settings', 'password'],
    children: [
      ['/admin/notices', 'Notice Board', 'notices'],
      ['/admin/settings', 'Settings', 'settings'],
      ['/admin/password', 'Change Password', 'password'],
    ],
  },
];

function sidenav(actor, active, stats) {
  let html = `<ul id="slide-out" class="sidenav sidenav-fixed">
    <li class="logo-item"><a href="/admin/dashboard" class="indigo darken-2 logo-link"><img class="logo" src="/admin/static/images/logo.png" alt="WinBuzz"></a></li>
    <li class="side-profile">
      <div class="side-profile-inner">${roleBadge(actor.role)}<div><div class="sp-name">${h(actor.name)}</div><div class="sp-user">@${h(actor.username)}</div></div></div>
    </li>`;
  for (const item of MENU) {
    if (item.type === 'link') {
      html += `<li><a href="${item.href}" class="side-link ${active === item.key ? 'active-menu' : ''}"><i class="material-icons">${item.icon}</i>${h(item.label)}</a></li>`;
      continue;
    }
    const open = item.keys.includes(active);
    html += `<li>
      <div class="collapsible-header ${open ? 'active' : ''}"><i class="material-icons">${item.icon}</i><span>${h(item.label)}</span><i class="material-icons chev">${open ? 'expand_less' : 'expand_more'}</i></div>
      <div class="collapsible-body" ${open ? 'style="display:block"' : 'style="display:none"'}>
        <ul>${item.children.map(([href, label, key]) => `<li><a href="${href}" class="${active === key ? 'active-menu' : ''}">${h(label)}</a></li>`).join('')}</ul>
      </div>
    </li>`;
  }
  // Direct reports quick list (the real panel keeps a user list in the sidenav).
  const kids = store.descendantIds(actor.id).map(store.getUser).filter(Boolean).slice(0, 10);
  if (kids.length) {
    html += `<li class="side-users-head"><i class="material-icons">group</i> My Users <span class="count">${stats.users}</span></li>
      <li class="user-list"><ul>${kids.map((u) => `<li><a href="/admin/statement?user=${u.id}">${roleBadge(u.role)}<span class="ul-name">${h(u.username)}</span><span class="ul-bal">${money(u.balance)}</span></a></li>`).join('')}</ul></li>`;
  }
  html += `<li class="side-logout"><a href="#" data-post="/admin/api/logout" class="side-link"><i class="material-icons">exit_to_app</i>Logout</a></li></ul>`;
  return html;
}

function layout({ title, csrf, actor, active, body, state }) {
  const stats = store.actorStats(actor);
  const plClass = stats.backendPL >= 0 ? 'val-green' : 'val-red';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="csrf-token" content="${h(csrf)}">
  <title>${h(title)} | ${h(state.settings.siteName)} Admin</title>
  <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700;900&display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">
  <link rel="stylesheet" href="/admin/static/vendor/materialize.min.css">
  <link rel="stylesheet" href="/admin/static/css/style.css">
  <link rel="stylesheet" href="/admin/static/css/admin.css">
</head>
<body class="admin-body">
  ${sidenav(actor, active, stats)}
  <header>
    <nav class="indigo">
      <div class="nav-wrapper">
        <a href="#" data-target="slide-out" class="sidenav-trigger"><i class="material-icons">menu</i></a>
        <span class="page-brand"><i class="material-icons">shield</i> ${h(state.settings.siteName)} Admin Panel</span>
        <ul class="right">
          <li><a class="dropdown-trigger user-menu" href="#" data-target="user-dropdown"><i class="material-icons">account_circle</i><span class="user-menu-name hide-on-small-only">${h(actor.username)}</span><i class="material-icons">arrow_drop_down</i></a></li>
        </ul>
      </div>
    </nav>
  </header>
  <ul id="user-dropdown" class="dropdown-content">
    <li><a href="/admin/user/${actor.id}"><i class="material-icons">person</i>My Profile</a></li>
    <li><a href="/admin/statement?user=${actor.id}"><i class="material-icons">receipt_long</i>Account Statement</a></li>
    <li><a href="/admin/password"><i class="material-icons">lock</i>Change Password</a></li>
    <li><a href="#" data-post="/admin/api/logout"><i class="material-icons">exit_to_app</i>Logout</a></li>
  </ul>
  <main>
    <div class="top_bar row">
      <div class="col s6 m4 l3 tb-cell balance"><span class="stat-label">Balance</span><span id="user_balance" class="plus">${money(actor.balance)}</span></div>
      <div class="col s6 m4 l3 tb-cell expose"><span class="stat-label">Expose</span><span id="user_expose">${money(stats.exposure)}</span></div>
      <div class="col s4 m4 l2 tb-cell backend_balance"><span class="stat-label">Backend</span><span id="backend_balance">${money(stats.backendBalance)}</span></div>
      <div class="col s4 m3 l2 tb-cell backend_expose"><span class="stat-label">Backend Expose</span><span id="backend_expose">${money(stats.backendExpose)}</span></div>
      <div class="col s4 m3 l2 tb-cell backend_pl"><span class="stat-label">Backend P/L</span><span id="user_pl" class="${plClass}">${money(stats.backendPL)}</span></div>
    </div>
    <div class="admin-main">${body}</div>
  </main>
  <div id="modal_user_action" class="modal adm-modal">
    <div class="modal-content">
      <h4 id="ua_title">Update User</h4>
      <p id="ua_desc" class="adm-muted"></p>
      <form id="ua_form" data-api-form="" data-reload="false">
        <input type="hidden" name="_token" value="${h(csrf)}">
        <div class="field"><label>Amount (₹)</label><input type="number" step="0.01" min="1" name="amount" id="ua_amount" required></div>
        <div class="row" style="margin-bottom:0">
          <div class="col s12 m6">${field('Method', select('method', [['UPI', 'UPI'], ['Bank', 'Bank / IMPS / NEFT'], ['USDT', 'USDT / Crypto'], ['Cash', 'Cash'], ['Wallet', 'Wallet']], 'UPI'))}</div>
          <div class="col s12 m6">${field('Reference / UTR', input('ref', '', 'placeholder="Optional"'))}</div>
        </div>
        ${field('Remark', input('note', '', 'placeholder="Optional note"'))}
        <div class="modal-footer" style="padding:10px 0 0;background:none">
          <a href="#!" class="modal-close btn-flat">Cancel</a>
          <button type="submit" class="btn waves-effect" id="ua_submit">Confirm</button>
        </div>
      </form>
    </div>
  </div>
  <script src="/admin/static/vendor/jquery.min.js"></script>
  <script src="/admin/static/vendor/materialize.min.js"></script>
  <script src="/admin/static/js/admin.js"></script>
</body>
</html>`;
}

function loginPage({ csrf, error, username = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>WinBuzz Admin — Sign In</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">
  <link rel="stylesheet" href="/admin/static/vendor/mz097/materialize.min.css">
  <link rel="stylesheet" href="/admin/static/css/login.css">
  <style>
    .error { color: #c62828; font-weight: 600; }
    [type="checkbox"] + label:before, [type="checkbox"]:not(.filled-in) + label:after { border-color: #FFF; }
    [type="checkbox"]:checked + label:before { border-right-color: #FFF; border-bottom-color: #FFF; }
  </style>
</head>
<body class="login-bg">
<div class="container login-page">
  <div class="d-flex justify-content-center h-100">
    <div class="card">
      <div class="card-header">
        <img class="responsive-img logo" src="/admin/static/images/logo.png" alt="WinBuzz">
      </div>
      <div class="card-body">
        <h2 class="text-center">Sign In</h2>
        <div class="row">
          <form action="/admin/login" method="POST" id="login-form">
            <input type="hidden" name="_token" value="${h(csrf)}">
            ${error ? `<p class="error center-align" style="margin:0 0 12px">${h(error)}</p>` : ''}
            <div class="input-group form-group">
              <div class="input-group-prepend"><span class="input-group-text"><i class="material-icons">person</i></span></div>
              <input type="text" class="form-control" placeholder="username" name="username" id="username" value="${h(username)}" autocomplete="username">
            </div>
            <div class="input-group form-group">
              <div class="input-group-prepend"><span class="input-group-text"><i class="material-icons">lock</i></span></div>
              <input type="password" class="form-control" placeholder="password" name="password" id="password" autocomplete="current-password">
            </div>
            <div class="input-group form-group" style="margin-bottom: 10px">
              <input type="checkbox" id="remember_me" name="remember_me" class="form-control"/>
              <label for="remember_me">Remember Me?</label>
            </div>
            <div class="form-group">
              <button type="submit" class="btn float-right login_btn" style="margin-bottom:10px">
                Login
                <div class="preloader-wrapper" style="width: 15px;height: 15px">
                  <div class="spinner-layer" style="border-color: white">
                    <div class="circle-clipper left"><div class="circle"></div></div>
                    <div class="gap-patch"><div class="circle"></div></div>
                    <div class="circle-clipper right"><div class="circle"></div></div>
                  </div>
                </div>
              </button>
            </div>
          </form>
        </div>
        <div class="login-demo-hint">Demo login — <b>admin</b> / <b>admin123</b></div>
      </div>
    </div>
  </div>
</div>
<script src="/admin/static/vendor/jquery-2.2.4.min.js"></script>
<script src="/admin/static/js/js.cookie-2.2.1.min.js"></script>
<script>
  $(document).ready(function () {
    var remember_me = Cookies.get('remember_me');
    $('.login_btn').click(function () { $('.preloader-wrapper').addClass('active'); });
    if (remember_me === "true") {
      $('#remember_me').prop('checked', true);
      $('#username').val(Cookies.get('username') || '');
      $('#password').val(Cookies.get('password') || '');
    }
    $("#login-form").on("submit", function () {
      if ($('#remember_me').prop('checked')) {
        Cookies.set('username', $('#username').val());
        Cookies.set('password', $('#password').val());
        Cookies.set('remember_me', true);
      } else {
        Cookies.set('username', ''); Cookies.set('password', ''); Cookies.set('remember_me', false);
      }
    });
  });
</script>
<script src="/admin/static/vendor/mz097/materialize.min.js"></script>
</body>
</html>`;
}

module.exports = {
  h, money, num, fmtDate, fmtDateInput, istDayStart, istDayEnd, withMsg,
  roleBadge, statusBadge, sw, field, input, numInput, select, checkboxField, csrfField,
  layout, loginPage, MENU,
};
