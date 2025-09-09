const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'slooze-secret-key';

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const db = getDb();
  
  db.get(`
    SELECT u.id, u.username, u.password, u.role_id, u.country_id, 
           r.name as role_name, c.name as country_name, c.code as country_code
    FROM users u
    JOIN roles r ON u.role_id = r.id
    JOIN countries c ON u.country_id = c.id
    WHERE u.username = ?
  `, [username], async (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role_name,
        role_id: user.role_id,
        country_id: user.country_id,
        country: user.country_name,
        country_code: user.country_code
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role_name,
        country: user.country_name,
        country_code: user.country_code
      }
    });
  });
});

router.get('/profile', authenticateToken, (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      country: req.user.country,
      country_code: req.user.country_code
    }
  });
});

router.get('/users', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const db = getDb();
  
  db.all(`
    SELECT u.id, u.username, r.name as role, c.name as country, u.created_at
    FROM users u
    JOIN roles r ON u.role_id = r.id
    JOIN countries c ON u.country_id = c.id
    ORDER BY u.created_at DESC
  `, (err, users) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ users });
  });
});

module.exports = router; 