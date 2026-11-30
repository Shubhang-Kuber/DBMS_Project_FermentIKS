const express = require('express');
const { getDb } = require('../config/mongo');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const col = () => getDb().collection('regional_recipe_variants');

router.get('/product/:productId', async (req, res) => {
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId)) return res.status(400).json({ error: 'Invalid product id' });
  const docs = await col()
    .find({ product_id: productId }, { projection: { _id: 0 } })
    .sort({ created_at: -1 })
    .toArray();
  res.json(docs);
});

router.post('/', async (req, res) => {
  const { product_id, region, recipe_text, ambient_humidity_pct, climate_notes } = req.body || {};
  const productId = Number(product_id);
  if (!Number.isInteger(productId) || !region || !recipe_text) {
    return res.status(400).json({ error: 'product_id, region and recipe_text are required' });
  }

  const doc = {
    product_id: productId,
    region,
    recipe_text,
    ambient_humidity_pct: ambient_humidity_pct ?? null,
    climate_notes: climate_notes || null,
    added_by_lab_id: req.user.lab_id,
    created_at: new Date(),
  };
  await col().insertOne(doc);
  delete doc._id;
  res.status(201).json(doc);
});

module.exports = router;
