const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireAccess } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', requireAccess('admin'), async (req, res) => {
  const [rows] = await pool.query(
    'SELECT lab_id, lab_name, email, access_level, created_at FROM Lab ORDER BY lab_id'
  );
  res.json(rows);
});

router.get('/audit-log', requireAccess('admin', 'verified'), async (req, res) => {
  const [rows] = await pool.query(
    `SELECT g.log_id, g.lab_id, l.lab_name, g.table_name, g.action, g.changed_at
       FROM Audit_Log g
       LEFT JOIN Lab l ON l.lab_id = g.lab_id
      ORDER BY g.changed_at DESC, g.log_id DESC
      LIMIT 100`
  );
  res.json(rows);
});

module.exports = router;
