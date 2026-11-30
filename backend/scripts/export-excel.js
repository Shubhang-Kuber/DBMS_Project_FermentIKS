// Exports every MySQL table and the 3 MongoDB collections into one Excel workbook:
//   backend/exports/fermentiks.xlsx   (one worksheet per table / collection)
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const pool = require('../src/config/db');
const { connectMongo, getDb, closeMongo } = require('../src/config/mongo');

const MYSQL_TABLES = [
  'Lab',
  'Food_Product',
  'Microbial_Strain',
  'Strain_Region_Tag',
  'Fermentation_Batch',
  'Sensor_Reading',
  'Safety_Audit',
  'Audit_Log',
  'Safety_Config',
];

const MONGO_COLLECTIONS = ['genomic_sequences', 'sensory_profiles', 'regional_recipe_variants'];

const OUT_DIR = path.join(__dirname, '..', 'exports');
const OUT_FILE = path.join(OUT_DIR, 'fermentiks.xlsx');

// Turns any value into something an Excel cell can hold.
function toCell(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value;
  if (Buffer.isBuffer(value)) return value.toString('hex');
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'object') {
    // BSON types (ObjectId, Decimal128, Long, ...) -> plain string
    if (value._bsontype) return value.toString();
    // Nested objects / arrays -> JSON text
    return JSON.stringify(value);
  }
  return value;
}

function addSheet(workbook, name, columns, rows) {
  const sheet = workbook.addWorksheet(name);
  sheet.columns = columns.map((c) => ({ header: c, key: c, width: Math.min(Math.max(c.length + 4, 12), 40) }));
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  for (const row of rows) {
    const out = {};
    for (const c of columns) out[c] = toCell(row[c]);
    sheet.addRow(out);
  }
  return rows.length;
}

async function exportMysql(workbook) {
  for (const table of MYSQL_TABLES) {
    // Table names come from the fixed list above, never from user input.
    const [rows, fields] = await pool.query(`SELECT * FROM \`${table}\``);
    const columns = fields.map((f) => f.name);
    const n = addSheet(workbook, table, columns, rows);
    console.log(`  MySQL  ${table}: ${n} rows`);
  }
}

async function exportMongo(workbook) {
  await connectMongo();
  const db = getDb();
  for (const name of MONGO_COLLECTIONS) {
    const docs = await db.collection(name).find({}).toArray();
    // _id first, then every other key found across all documents (first-seen order).
    const columns = ['_id'];
    for (const doc of docs) {
      for (const key of Object.keys(doc)) if (!columns.includes(key)) columns.push(key);
    }
    const n = addSheet(workbook, name, columns, docs);
    console.log(`  Mongo  ${name}: ${n} documents`);
  }
}

async function main() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'FermentIKS';
  workbook.created = new Date();

  console.log('Exporting FermentIKS data...');
  await exportMysql(workbook);
  await exportMongo(workbook);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  await workbook.xlsx.writeFile(OUT_FILE);
  console.log(`\nSuccess! Excel workbook written to:\n  ${OUT_FILE}`);
}

main()
  .then(async () => {
    await pool.end();
    await closeMongo();
  })
  .catch(async (err) => {
    console.error('Excel export failed:', err.message);
    try { await pool.end(); } catch (_) { /* ignore */ }
    try { await closeMongo(); } catch (_) { /* ignore */ }
    process.exit(1);
  });
