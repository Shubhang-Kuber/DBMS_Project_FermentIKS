const express = require('express');
const { getDb } = require('../config/mongo');
const { requireAuth, requireAccess } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const col = () => getDb().collection('genomic_sequences');

router.get('/strain/:strainId', async (req, res) => {
  const strainId = Number(req.params.strainId);
  if (!Number.isInteger(strainId)) return res.status(400).json({ error: 'Invalid strain id' });
  const doc = await col().findOne({ strain_id: strainId }, { projection: { _id: 0 } });
  if (!doc) return res.status(404).json({ error: 'No genomic sequence for this strain' });
  res.json(doc);
});

// Upsert; only verified labs/admins may write genomic IP.
router.put('/strain/:strainId', requireAccess('verified', 'admin'), async (req, res) => {
  const strainId = Number(req.params.strainId);
  if (!Number.isInteger(strainId)) return res.status(400).json({ error: 'Invalid strain id' });

  const { sequence, sequencing_method, notes } = req.body || {};
  if (typeof sequence !== 'string' || !/^[ACGTNacgtn]+$/.test(sequence)) {
    return res.status(400).json({ error: 'sequence must be a DNA string (A, C, G, T, N)' });
  }
  const clean = sequence.toUpperCase();

  const doc = {
    strain_id: strainId,
    sequence: clean,
    length_bp: clean.length,
    sequencing_method: sequencing_method || null,
    notes: notes || null,
    updated_by_lab_id: req.user.lab_id,
    updated_at: new Date(),
  };
  await col().replaceOne({ strain_id: strainId }, doc, { upsert: true });
  res.json(doc);
});

module.exports = router;
