const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/batch/:batchId', async (req, res) => {
  const [rows] = await pool.query(
    'SELECT * FROM Sensor_Reading WHERE batch_id = ? ORDER BY reading_id',
    [req.params.batchId]
  );
  res.json(rows);
});

// POST /api/readings  { batch_id, ph_value, temperature_c, reading_time? }
// The values are typed in by a lab technician (or inserted by a seed script).
router.post('/', async (req, res) => {
  const { batch_id, ph_value, temperature_c, reading_time } = req.body || {};
  const ph = Number(ph_value);
  const temp = Number(temperature_c);
  if (!batch_id || !Number.isFinite(ph) || !Number.isFinite(temp)) {
    return res.status(400).json({ error: 'batch_id, ph_value and temperature_c are required' });
  }
  if (ph < 0 || ph > 14) return res.status(400).json({ error: 'ph_value must be 0-14' });

  const when = reading_time ? new Date(reading_time) : new Date();
  if (Number.isNaN(when.getTime())) {
    return res.status(400).json({ error: 'Invalid reading_time' });
  }

  const conn = await pool.getConnection();
  try {
    // 1. Explicit transaction on a dedicated pooled connection.
    await conn.beginTransaction();

    // 2. Row lock on the batch. This serializes concurrent reading inserts for the SAME
    //    batch (the second request waits here until the first commits), while inserts
    //    for different batches lock different rows and never block each other. Without
    //    it, two near-simultaneous readings would both compute the same MAX(reading_id)+1
    //    (duplicate-key failure / lost reading) and could overwrite each other's
    //    last_ph/last_temp_c cache with stale values (lost-update), or let one request
    //    read a half-written cache (dirty-read style anomaly).
    const [batchRows] = await conn.query(
      'SELECT batch_id FROM Fermentation_Batch WHERE batch_id = ? FOR UPDATE',
      [batch_id]
    );
    if (!batchRows.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'Batch not found' });
    }

    // 3. Next per-batch reading_id (safe because we hold the batch row lock).
    const [[{ next_id }]] = await conn.query(
      'SELECT COALESCE(MAX(reading_id), 0) + 1 AS next_id FROM Sensor_Reading WHERE batch_id = ?',
      [batch_id]
    );

    // 4. Insert the reading and refresh the batch's cached latest values atomically.
    await conn.query(
      `INSERT INTO Sensor_Reading (batch_id, reading_id, reading_time, ph_value, temperature_c)
       VALUES (?, ?, ?, ?, ?)`,
      [batch_id, next_id, when, ph, temp]
    );
    // Only move the cache forward in time, so a back-dated reading can't clobber it.
    await conn.query(
      `UPDATE Fermentation_Batch
          SET last_ph = ?, last_temp_c = ?, last_reading_time = ?
        WHERE batch_id = ?
          AND (last_reading_time IS NULL OR last_reading_time <= ?)`,
      [ph, temp, when, batch_id, when]
    );

    // 5. Commit (releases the row lock).
    await conn.commit();
    res.status(201).json({ batch_id: Number(batch_id), reading_id: next_id, ph_value: ph, temperature_c: temp });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

module.exports = router;
