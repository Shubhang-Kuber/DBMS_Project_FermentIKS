// Runs schema.sql, triggers.sql, procedures.sql, seed.sql in order.
// Usage: node scripts/run-sql.js
// The mysql2 driver has no DELIMITER support (it is a mysql-client feature), so this script
// splits the files itself, honoring DELIMITER lines, and sends one statement at a time.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const FILES = ['schema.sql', 'triggers.sql', 'procedures.sql', 'seed.sql'];

function splitStatements(sql) {
  const statements = [];
  let delimiter = ';';
  let buffer = '';

  for (const line of sql.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (/^DELIMITER\s+/i.test(trimmed)) {
      delimiter = trimmed.split(/\s+/)[1];
      continue;
    }
    if (trimmed.startsWith('--') || trimmed === '') {
      if (buffer.trim() === '') continue;
    }
    buffer += line + '\n';
    if (trimmed.endsWith(delimiter)) {
      const stmt = buffer.trim().slice(0, -delimiter.length).trim();
      if (stmt) statements.push(stmt);
      buffer = '';
    }
  }
  if (buffer.trim()) statements.push(buffer.trim());
  return statements;
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  const hash = await bcrypt.hash('password123', 10);

  for (const file of FILES) {
    let sql = fs.readFileSync(path.join(__dirname, '..', 'src', 'sql', file), 'utf8');
    sql = sql.replace(/__PASSWORD_HASH__/g, hash);
    const statements = splitStatements(sql);
    console.log(`Running ${file} (${statements.length} statements)...`);
    for (const stmt of statements) {
      await conn.query(stmt);
    }
  }

  await conn.end();
  console.log('Done. Seed logins use password "password123".');
}

main().catch((err) => {
  console.error('SQL run failed:', err.message);
  process.exit(1);
});
