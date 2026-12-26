// language: JavaScript, file: server.js, runtime: Node 20+, target: Railway / local
// Serves the WinBuzz front-end and feeds every host its config so the SPA boots on any domain.
const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 8080;
const PUBLIC_DIR = path.join(__dirname, 'public');
const HOST_CONFIG = path.join(PUBLIC_DIR, 'config', 'winbuzz.biz.json');

app.disable('x-powered-by');
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} ua=${(req.headers['user-agent'] || '').slice(0, 60)}`);
  next();
});

// Admin panel clone mounted at /admin (login at /admin/login).
app.use('/admin', require('./admin'));

// Any hostname asking for /config/<host>.json gets the WinBuzz host config.
app.get('/config/:file', (req, res) => {
  if (!req.params.file.endsWith('.json')) return res.status(404).end();
  res.set('Cache-Control', 'public, max-age=300');
  res.sendFile(HOST_CONFIG);
});

app.use(express.static(PUBLIC_DIR, {
  index: false,
  setHeaders(res, filePath) {
    if (/\.(js|css)$/.test(filePath)) res.set('Cache-Control', 'public, max-age=3600');
  },
}));

app.get('/healthz', (req, res) => res.json({ ok: true }));

// SPA fallback: every other GET renders index.html so Angular routes deep-link cleanly.
app.get('*', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`WinBuzz clone listening on :${PORT}`);
});
