const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

// POST /api/auth/login  { email, password }
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const [rows] = await pool.query(
    'SELECT lab_id, lab_name, password_hash, access_level FROM Lab WHERE email = ?',
    [email]
  );
  const lab = rows[0];
  const ok = lab && (await bcrypt.compare(password, lab.password_hash));
  if (!ok) return res.status(401).json({ error: 'Invalid email or password' });

  const payload = {
    lab_id: lab.lab_id,
    lab_name: lab.lab_name,
    access_level: lab.access_level,
  };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, lab: payload });
});

module.exports = router;
