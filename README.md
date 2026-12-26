# WinBuzz Clone

Same-to-same replica of **winbuzz.biz** — the WinBuzz online betting exchange front-end (Angular SPA) with a small Node/Express server that serves it and makes it work on any domain (Railway, custom domain, localhost).

- **Live:** https://winbuzz-clone-production-f1e61ba6.up.railway.app
- **Source:** https://github.com/zu-techT/winbuzz-clone

## What's inside

```
winbuzz-clone/
├── server.js              # Express server (static + spa fallback + host config)
├── package.json           # npm start -> node server.js
└── public/                # byte-for-byte mirror of winbuzz.biz
    ├── index.html
    ├── *.js               # runtime, polyfills, main, vendor + lazy chunks
    ├── styles.*.css       # component styles
    ├── assets/            # css, js, img, fonts, icons, casino art
    └── config/winbuzz.biz.json   # host config (branding, socials, API, pusher)
```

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
