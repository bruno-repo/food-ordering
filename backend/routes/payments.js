const express = require('express');
const { getDb } = require('../database/init');
const { authenticateToken, requirePermission } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  const db = getDb();
  
  db.all(`
    SELECT * FROM payment_methods 
    WHERE user_id = ?
    ORDER BY is_default DESC, created_at DESC
  `, [req.user.id], (err, paymentMethods) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ paymentMethods });
  });
});

router.post('/', authenticateToken, requirePermission('all'), (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { user_id, card_type, last_four, expiry_month, expiry_year, is_default } = req.body;

  if (!user_id || !card_type || !last_four || !expiry_month || !expiry_year) {
    return res.status(400).json({ error: 'All payment method fields are required' });
  }

  const db = getDb();
  
  if (is_default) {
    db.run(`
      UPDATE payment_methods SET is_default = 0 WHERE user_id = ?
    `, [user_id], (err) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      addPaymentMethod();
    });
  } else {
    addPaymentMethod();
  }

  function addPaymentMethod() {
    db.run(`
      INSERT INTO payment_methods (user_id, card_type, last_four, expiry_month, expiry_year, is_default)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [user_id, card_type, last_four, expiry_month, expiry_year, is_default || 0], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to add payment method' });
      }

      res.status(201).json({
        message: 'Payment method added successfully',
        id: this.lastID
      });
    });
  }
});

router.put('/:id', authenticateToken, requirePermission('all'), (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { id } = req.params;
  const { card_type, last_four, expiry_month, expiry_year, is_default } = req.body;

  if (!card_type || !last_four || !expiry_month || !expiry_year) {
    return res.status(400).json({ error: 'All payment method fields are required' });
  }

  const db = getDb();
  
  db.get(`
    SELECT user_id FROM payment_methods WHERE id = ?
  `, [id], (err, paymentMethod) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!paymentMethod) {
      return res.status(404).json({ error: 'Payment method not found' });
    }

    if (is_default) {
      db.run(`
        UPDATE payment_methods SET is_default = 0 WHERE user_id = ?
      `, [paymentMethod.user_id], (err) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        
        updatePaymentMethod();
      });
    } else {
      updatePaymentMethod();
    }

    function updatePaymentMethod() {
      db.run(`
        UPDATE payment_methods 
        SET card_type = ?, last_four = ?, expiry_month = ?, expiry_year = ?, is_default = ?
        WHERE id = ?
      `, [card_type, last_four, expiry_month, expiry_year, is_default || 0, id], (err) => {
        if (err) {
          return res.status(500).json({ error: 'Failed to update payment method' });
        }

        res.json({
          message: 'Payment method updated successfully'
        });
      });
    }
  });
});

router.delete('/:id', authenticateToken, requirePermission('all'), (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { id } = req.params;
  const db = getDb();
  
  db.run(`
    DELETE FROM payment_methods WHERE id = ?
  `, [id], (err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to delete payment method' });
    }

    res.json({
      message: 'Payment method deleted successfully'
    });
  });
});

module.exports = router; 