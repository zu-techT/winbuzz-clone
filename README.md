# WinBuzz Clone

Same-to-same replica of **winbuzz.biz** — the WinBuzz online betting exchange front-end (Angular SPA) with a small Node/Express server that serves it and makes it work on any domain (Railway, custom domain, localhost).

- **Live:** https://winbuzz-clone-production-f1e61ba6.up.railway.app
- **Admin panel:** https://winbuzz-clone-production-f1e61ba6.up.railway.app/admin
- **Source:** https://github.com/zu-techT/winbuzz-clone

## What's inside

```
winbuzz-clone/
├── server.js              # Express server (static + spa fallback + host config + /admin)
├── admin/                 # WinBuzz V9-style admin panel backend (Express router + demo data)
│   ├── index.js           # /admin routes, session login, CSRF-protected JSON APIs
│   ├── store.js           # seeded demo state + users / ledger / bets / casino / notices logic
│   ├── guest.js           # live guest-API bridge (events, match odds, bookmakers, fancies)
│   ├── ui.js              # layout, sidebar, login page + shared HTML helpers
│   ├── views.js           # dashboard, event detail, fancy position modals
│   └── views2.js          # users, statement, profit/loss, bets, casino, transactions, notices, settings
├── package.json           # npm start -> node server.js
└── public/                # byte-for-byte mirror of winbuzz.biz
    ├── index.html
    ├── *.js               # runtime, polyfills, main, vendor + lazy chunks
    ├── styles.*.css       # component styles
    ├── assets/            # css, js, img, fonts, icons, casino art
    ├── admin/             # admin panel static assets (real V9 style.css, login.css, vendor libs)
    └── config/winbuzz.biz.json   # host config (branding, socials, API, pusher)
```

## Admin panel (`/admin`)

A same-to-same style clone of `https://admin.winbuzz.biz` (Laravel V9 admin) running inside this same Express app — real V9 stylesheet, Materialize + jQuery, blue gradient sign-in page, dark sidebar, white top nav and the dark Balance / Expose / Backend / Backend Expose / Backend P/L summary bar.

**Demo login** (shown subtly on the login page):

```
URL:      /admin  (redirects to /admin/login)
Username: admin
Password: admin123
```

Features:

- **Login** — session cookie + CSRF token, Remember Me, bad-credential error, auto-redirect to login on session expiry.
- **Live event board** — live events from the WinBuzz guest API (in-play first, grouped sport pills, search, favourite stars, event on/off and Bet Allow switches, pagination); falls back to seeded local events if the feed is unreachable.
- **Event detail** — Match Odds back/lay editor, Bookmaker cards, Fancy table with back/lay odds editing and min/max limits, recent bets.
- **Users** — hierarchy (super admin → master → client), search/status filters, create user, user settings (limits, exposure, status, password), deposit / withdraw with approve-reject flow.
- **Account statement** — running ledger with opening balance, credit/debit entries, date range.
- **Profit / Loss** — period P/L with Balance / Exposure / Backend / Backend Exposure / Backend P/L chip summary.
- **Bets** — Matched / Unmatched / Fancy / Deleted / All tabs, fancy position modal, cancel unmatched bets.
- **Casino** — games list with result declaration (winner name) and results history.
- **Transactions** — pending deposits/withdrawals with approve/reject actions and history.
- **Notices**, **Settings** (site/contact/limits), **Password** change, and logout.

Notes:

- All admin data is **seeded demo state** persisted to `admin/data/state.json` (gitignored; `ADMIN_DATA_FILE` overrides the path). Railway's filesystem is ephemeral, so the demo data re-seeds cleanly on each deploy.
- Admin sessions are in-memory, so a deploy/restart signs everyone out.
- Change the demo password after first login via **Password** in the sidebar.

## How it works

- The original Angular bundle is served unchanged except one hook in `main.*.js`:
  it fetches `config/<hostname>.json` from **this** server instead of `speedcdn.io`.
  `server.js` answers `/config/*.json` with `public/config/winbuzz.biz.json`, so the
  app boots with WinBuzz's real settings on any domain (`localhost`, `*.up.railway.app`, custom domain).
- Guest data (live matches, odds, casino list, banners, menus) is pulled from the public
  WinBuzz guest API (`https://api.d221exch.com`, CORS `*`), so the clone is live — not a static mock.
- Deep links (`/dashboard`, `/inplay`, `/m/...`) fall back to `index.html`.
- `/healthz` returns `{"ok":true}` for uptime checks.

## Run locally

```bash
npm install
npm start
# http://localhost:8080
```

Requires Node 20+.

## Deploy on Railway

1. Push this repo to GitHub.
2. Railway → **New Project → Deploy from GitHub repo** → pick this repo.
3. Railway (Nixpacks) detects `package.json` and runs `npm start`; `PORT` is injected automatically.
4. Generate a domain (Settings → Networking → Generate Domain). Done.

Or with the Railway CLI:

```bash
railway login
railway init
railway up
railway domain
```

## Notes

- `server.js` logs each request method + path (visible in Railway deploy logs).
- Host config can be edited in `public/config/winbuzz.biz.json` (branding, WhatsApp links, APK link, Pusher key, API domain).
