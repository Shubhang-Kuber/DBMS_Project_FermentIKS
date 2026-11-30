require('dotenv').config();
const app = require('./app');
const pool = require('./config/db');
const { connectMongo } = require('./config/mongo');

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set (see .env.example)');
  await pool.query('SELECT 1');
  console.log('MySQL connected');
  await connectMongo();
  console.log('MongoDB connected');
  app.listen(PORT, () => console.log(`FermentIKS API listening on http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
