const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM Food_Product ORDER BY product_id');
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM Food_Product WHERE product_id = ?', [
    req.params.id,
  ]);
  if (!rows.length) return res.status(404).json({ error: 'Product not found' });
  res.json(rows[0]);
});

router.post('/', async (req, res) => {
  const { product_name, region, primary_ingredient } = req.body || {};
  if (!product_name) return res.status(400).json({ error: 'product_name is required' });
  const [result] = await pool.query(
    'INSERT INTO Food_Product (product_name, region, primary_ingredient) VALUES (?, ?, ?)',
    [product_name, region || null, primary_ingredient || null]
  );
  res.status(201).json({ product_id: result.insertId, product_name, region, primary_ingredient });
});

module.exports = router;
