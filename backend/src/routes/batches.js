const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const BATCH_SELECT = `
  SELECT b.*, p.product_name, s.species_name
    FROM Fermentation_Batch b
    JOIN Food_Product p ON p.product_id = b.product_id
    JOIN Microbial_Strain s ON s.strain_id = b.strain_id`;

router.get('/', async (req, res) => {
  const [rows] = await pool.query(`${BATCH_SELECT} ORDER BY b.batch_id`);
  res.json(rows);
});

router.get('/:id/recommendation', async (req, res) => {
  const [result] = await pool.query('CALL recommend_termination(?)', [req.params.id]);
  // CALL returns [resultSets, ...]; the first result set holds our single row.
  const row = result[0] && result[0][0];
  if (!row) return res.status(404).json({ error: 'Batch not found' });
  res.json(row);
});

router.get('/:id', async (req, res) => {
  const [rows] = await pool.query(`${BATCH_SELECT} WHERE b.batch_id = ?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Batch not found' });
  res.json(rows[0]);
});

router.post('/', async (req, res) => {
  const { product_id, strain_id, start_date, duration_hours } = req.body || {};
  if (!product_id || !strain_id) {
    return res.status(400).json({ error: 'product_id and strain_id are required' });
  }
  try {
    const [result] = await pool.query(
      `INSERT INTO Fermentation_Batch (product_id, strain_id, start_date, duration_hours)
       VALUES (?, ?, COALESCE(?, CURDATE()), ?)`,
      [product_id, strain_id, start_date || null, duration_hours ?? null]
    );
    res.status(201).json({ batch_id: result.insertId, status: 'fermenting' });
  } catch (err) {
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'Unknown product_id or strain_id' });
    }
    throw err;
  }
});

module.exports = router;
