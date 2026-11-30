require('dotenv').config();
const mysql = require('mysql2/promise');

// Shared MySQL connection pool. Routes use pool.query() for single statements and
// pool.getConnection() when they need a transaction or a session variable.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'fermentiks',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
});

module.exports = pool;
