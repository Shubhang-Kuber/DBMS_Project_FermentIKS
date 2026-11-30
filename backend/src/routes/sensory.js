const express = require('express');
const { getDb } = require('../config/mongo');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const col = () => getDb().collection('sensory_profiles');

router.get('/batch/:batchId', async (req, res) => {
  const batchId = Number(req.params.batchId);
  if (!Number.isInteger(batchId)) return res.status(400).json({ error: 'Invalid batch id' });
  const doc = await col().findOne({ batch_id: batchId }, { projection: { _id: 0 } });
  if (!doc) return res.status(404).json({ error: 'No sensory profile for this batch' });
  res.json(doc);
});

// Upsert. `attributes` is a free-form map of axis -> score and differs per product.
router.put('/batch/:batchId', async (req, res) => {
  const batchId = Number(req.params.batchId);
  if (!Number.isInteger(batchId)) return res.status(400).json({ error: 'Invalid batch id' });

  const { product_name, attributes, tasting_notes } = req.body || {};
  if (!attributes || typeof attributes !== 'object' || Array.isArray(attributes)) {
    return res.status(400).json({ error: 'attributes must be an object of axis:score pairs' });
  }

  const doc = {
    batch_id: batchId,
    product_name: product_name || null,
    attributes,
    tasting_notes: tasting_notes || null,
    logged_by_lab_id: req.user.lab_id,
    updated_at: new Date(),
  };
  await col().replaceOne({ batch_id: batchId }, doc, { upsert: true });
  res.json(doc);
});

module.exports = router;
