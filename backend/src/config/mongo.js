require('dotenv').config();
const { MongoClient } = require('mongodb');

let client = null;
let db = null;

// Connects once at startup; getDb() returns the shared database handle.
async function connectMongo() {
  if (db) return db;
  client = new MongoClient(process.env.MONGO_URI || 'mongodb://localhost:27017');
  await client.connect();
  db = client.db(process.env.MONGO_DB_NAME || 'fermentiks');
  return db;
}

function getDb() {
  if (!db) throw new Error('MongoDB not connected. Call connectMongo() first.');
  return db;
}

async function closeMongo() {
  if (client) await client.close();
  client = null;
  db = null;
}

module.exports = { connectMongo, getDb, closeMongo };
