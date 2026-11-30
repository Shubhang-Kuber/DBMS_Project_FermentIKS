const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.*, l.lab_name
       FROM Safety_Audit a
       JOIN Lab l ON l.lab_id = a.lab_id
      ORDER BY a.audit_date DESC, a.audit_id DESC`
  );
  res.json(rows);
});

// POST /api/audits  { batch_id, pathogen_count }
// Inserting into Safety_Audit fires trg_safety_isolation, which isolates the batch
// automatically if pathogen_count exceeds the configured threshold.
router.post('/', async (req, res) => {
  const { batch_id, pathogen_count } = req.body || {};
  const count = Number(pathogen_count);
  if (!batch_id || !Number.isInteger(count) || count < 0) {
    return res
      .status(400)
      .json({ error: 'batch_id and a non-negative integer pathogen_count are required' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO Safety_Audit (batch_id, lab_id, pathogen_count) VALUES (?, ?, ?)',
      [batch_id, req.user.lab_id, count]
    );
    const [rows] = await pool.query(
      'SELECT status FROM Fermentation_Batch WHERE batch_id = ?',
      [batch_id]
    );
    const status = rows[0].status;
    res.status(201).json({
      audit_id: result.insertId,
      batch_id: Number(batch_id),
      pathogen_count: count,
      batch_status: status,
      isolated: status === 'isolated',
    });
  } catch (err) {
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'Unknown batch_id' });
    }
    throw err;
  }
});

module.exports = router;
