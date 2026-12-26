#!/usr/bin/env node
// Exports the current admin state to a MySQL / MariaDB dump (schema + data).
// Usage: npm run export:sql  ->  sql/winbuzz_admin.mysql.sql
//        ADMIN_DB_FILE=/path/to/file.sqlite node scripts/export-sql.js /path/out.sql
const fs = require('fs');
const path = require('path');

const outPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'sql', 'winbuzz_admin.mysql.sql'));

// Opening the store ensures the SQLite DB exists and is seeded if empty.
const store = require('../admin/store');
const sqldump = require('../admin/sqldump');

const dump = sqldump.buildMysqlDump(store.state);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, dump);
console.log(`SQL dump written: ${outPath} (${(dump.length / 1024).toFixed(1)} KB)`);
