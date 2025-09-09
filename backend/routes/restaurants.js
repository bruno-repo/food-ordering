const express = require('express');
const { getDb } = require('../database/init');
const { authenticateToken, requirePermission, countryAccessControl } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, requirePermission('view_restaurants'), countryAccessControl, (req, res) => {
  const db = getDb();
  let query, params;

  if (req.user.role === 'admin') {
    query = `
      SELECT r.*, c.name as country_name, c.code as country_code,
             COUNT(m.id) as menu_item_count
      FROM restaurants r
      JOIN countries c ON r.country_id = c.id
      LEFT JOIN menu_items m ON r.id = m.restaurant_id
      GROUP BY r.id
      ORDER BY r.name
    `;
    params = [];
  } else {
    query = `
      SELECT r.*, c.name as country_name, c.code as country_code,
             COUNT(m.id) as menu_item_count
      FROM restaurants r
      JOIN countries c ON r.country_id = c.id
      LEFT JOIN menu_items m ON r.id = m.restaurant_id
      WHERE r.country_id = ?
      GROUP BY r.id
      ORDER BY r.name
    `;
    params = [req.userCountryId];
  }

  db.all(query, params, (err, restaurants) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ restaurants });
  });
});

router.get('/:id', authenticateToken, requirePermission('view_restaurants'), countryAccessControl, (req, res) => {
  const { id } = req.params;
  const db = getDb();
  let query, params;

  if (req.user.role === 'admin') {
    query = `
      SELECT r.*, c.name as country_name, c.code as country_code
      FROM restaurants r
      JOIN countries c ON r.country_id = c.id
      WHERE r.id = ?
    `;
    params = [id];
  } else {
    query = `
      SELECT r.*, c.name as country_name, c.code as country_code
      FROM restaurants r
      JOIN countries c ON r.country_id = c.id
      WHERE r.id = ? AND r.country_id = ?
    `;
    params = [id, req.userCountryId];
  }

  db.get(query, params, (err, restaurant) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }

    res.json({ restaurant });
  });
});

router.get('/:id/menu', authenticateToken, requirePermission('view_restaurants'), countryAccessControl, (req, res) => {
  const { id } = req.params;
  const db = getDb();
  let query, params;

  if (req.user.role === 'admin') {
    query = `
      SELECT m.*, r.country_id
      FROM menu_items m
      JOIN restaurants r ON m.restaurant_id = r.id
      WHERE m.restaurant_id = ? AND m.available = 1
      ORDER BY m.category, m.name
    `;
    params = [id];
  } else {
    query = `
      SELECT m.*, r.country_id
      FROM menu_items m
      JOIN restaurants r ON m.restaurant_id = r.id
      WHERE m.restaurant_id = ? AND r.country_id = ? AND m.available = 1
      ORDER BY m.category, m.name
    `;
    params = [id, req.userCountryId];
  }

  db.all(query, params, (err, menuItems) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (menuItems.length === 0) {
      return res.status(404).json({ error: 'Restaurant or menu not found' });
    }

    res.json({ menuItems });
  });
});

router.post('/', authenticateToken, requirePermission('all'), (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { name, description, country_id, address, phone } = req.body;

  if (!name || !country_id) {
    return res.status(400).json({ error: 'Name and country are required' });
  }

  const db = getDb();
  
  db.run(`
    INSERT INTO restaurants (name, description, country_id, address, phone)
    VALUES (?, ?, ?, ?, ?)
  `, [name, description, country_id, address, phone], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.status(201).json({
      message: 'Restaurant created successfully',
      id: this.lastID
    });
  });
});

router.post('/:id/menu', authenticateToken, requirePermission('all'), (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { id } = req.params;
  const { name, description, price, category } = req.body;

  if (!name || !price) {
    return res.status(400).json({ error: 'Name and price are required' });
  }

  const db = getDb();
  
  db.run(`
    INSERT INTO menu_items (restaurant_id, name, description, price, category)
    VALUES (?, ?, ?, ?, ?)
  `, [id, name, description, price, category], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.status(201).json({
      message: 'Menu item created successfully',
      id: this.lastID
    });
  });
});

module.exports = router; 