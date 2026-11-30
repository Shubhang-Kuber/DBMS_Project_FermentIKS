const express = require('express');
const pool = require('../config/db');
const { getDb } = require('../config/mongo');
const { requireAuth, requireAccess } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

async function fetchStrainWithTags(id) {
  const [rows] = await pool.query('SELECT * FROM Microbial_Strain WHERE strain_id = ?', [id]);
  if (!rows.length) return null;
  const [tags] = await pool.query(
    'SELECT region_tag FROM Strain_Region_Tag WHERE strain_id = ? ORDER BY region_tag',
    [id]
  );
  return { ...rows[0], gi_region_tags: tags.map((t) => t.region_tag) };
}

router.get('/', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT s.*, l.lab_name AS managing_lab_name
       FROM Microbial_Strain s
       LEFT JOIN Lab l ON l.lab_id = s.managing_lab_id
      ORDER BY s.strain_id`
  );
  res.json(rows);
});

// GET /api/strains/:id/full
// Application-layer join: MySQL and MongoDB cannot be joined directly (there are no
// cross-database foreign keys), so we read the strain + region tags from MySQL, read the
// genomic_sequences document from MongoDB (matched on the plain number strain_id), and
// merge the two results here in Node before responding.
router.get('/:id/full', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid strain id' });

  const strain = await fetchStrainWithTags(id);
  if (!strain) return res.status(404).json({ error: 'Strain not found' });

  const genomic = await getDb().collection('genomic_sequences').findOne({ strain_id: id });
  if (genomic) delete genomic._id;

  res.json({ ...strain, genomic_sequence: genomic || null });
});

router.get('/:id', async (req, res) => {
  const strain = await fetchStrainWithTags(req.params.id);
  if (!strain) return res.status(404).json({ error: 'Strain not found' });
  res.json(strain);
});

// Creating a strain registers protected IP, so it is limited to verified/admin labs.
// The creating lab becomes the managing lab.
router.post('/', requireAccess('verified', 'admin'), async (req, res) => {
  const { species_name, ideal_pH, optimal_temp_c, is_gi_protected, gi_region_tags } =
    req.body || {};
  if (!species_name) return res.status(400).json({ error: 'species_name is required' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      `INSERT INTO Microbial_Strain
         (species_name, ideal_pH, optimal_temp_c, is_gi_protected, managing_lab_id)
       VALUES (?, ?, ?, ?, ?)`,
      [species_name, ideal_pH ?? null, optimal_temp_c ?? null, !!is_gi_protected, req.user.lab_id]
    );
    if (Array.isArray(gi_region_tags)) {
      for (const tag of new Set(gi_region_tags)) {
        await conn.query('INSERT INTO Strain_Region_Tag (strain_id, region_tag) VALUES (?, ?)', [
          result.insertId,
          tag,
        ]);
      }
    }
    await conn.commit();
    res.status(201).json({ strain_id: result.insertId });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// PUT /api/strains/:id - only verified biotechnology labs (or admins) may modify protected
// strain IP. @current_lab_id is set on the SAME connection immediately before the UPDATE,
// because trg_strain_audit has no other way to know which lab made the change.
router.put('/:id', requireAccess('verified', 'admin'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid strain id' });

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query('SELECT * FROM Microbial_Strain WHERE strain_id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Strain not found' });
    const cur = rows[0];

    const b = req.body || {};
    const next = {
      species_name: b.species_name ?? cur.species_name,
      ideal_pH: b.ideal_pH ?? cur.ideal_pH,
      optimal_temp_c: b.optimal_temp_c ?? cur.optimal_temp_c,
      is_gi_protected: b.is_gi_protected ?? cur.is_gi_protected,
    };

    await conn.beginTransaction();
    await conn.query('SET @current_lab_id = ?', [req.user.lab_id]);
    await conn.query(
      `UPDATE Microbial_Strain
          SET species_name = ?, ideal_pH = ?, optimal_temp_c = ?, is_gi_protected = ?
        WHERE strain_id = ?`,
      [next.species_name, next.ideal_pH, next.optimal_temp_c, !!next.is_gi_protected, id]
    );
    if (Array.isArray(b.gi_region_tags)) {
      await conn.query('DELETE FROM Strain_Region_Tag WHERE strain_id = ?', [id]);
      for (const tag of new Set(b.gi_region_tags)) {
        await conn.query('INSERT INTO Strain_Region_Tag (strain_id, region_tag) VALUES (?, ?)', [
          id,
          tag,
        ]);
      }
    }
    await conn.commit();
    await conn.query('SET @current_lab_id = NULL');
    res.json({ message: 'Strain updated', strain_id: id });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

module.exports = router;
