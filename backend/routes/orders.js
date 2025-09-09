const express = require('express');
const { getDb } = require('../database/init');
const { authenticateToken, requirePermission, countryAccessControl } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticateToken, requirePermission('create_order'), countryAccessControl, (req, res) => {
  const { restaurant_id, items, payment_method_id } = req.body;

  if (!restaurant_id || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Restaurant ID and items are required' });
  }

  const db = getDb();
  
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    let totalAmount = 0;
    const orderItems = [];

    db.get(`
      SELECT r.*, c.name as country_name
      FROM restaurants r
      JOIN countries c ON r.country_id = c.id
      WHERE r.id = ?
    `, [restaurant_id], (err, restaurant) => {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: 'Database error' });
      }

      if (!restaurant) {
        db.run('ROLLBACK');
        return res.status(404).json({ error: 'Restaurant not found' });
      }

      if (req.user.role !== 'admin' && restaurant.country_id !== req.userCountryId) {
        db.run('ROLLBACK');
        return res.status(403).json({ error: 'Access denied to this restaurant' });
      }

      let processedItems = 0;
      items.forEach((item, index) => {
        db.get(`
          SELECT m.*, r.country_id
          FROM menu_items m
          JOIN restaurants r ON m.restaurant_id = r.id
          WHERE m.id = ? AND m.available = 1
        `, [item.menu_item_id], (err, menuItem) => {
          if (err) {
            db.run('ROLLBACK');
            return res.status(500).json({ error: 'Database error' });
          }

          if (!menuItem) {
            db.run('ROLLBACK');
            return res.status(400).json({ error: `Menu item ${item.menu_item_id} not found or unavailable` });
          }

          if (req.user.role !== 'admin' && menuItem.country_id !== req.userCountryId) {
            db.run('ROLLBACK');
            return res.status(403).json({ error: 'Access denied to this menu item' });
          }

          const itemTotal = menuItem.price * item.quantity;
          totalAmount += itemTotal;
          orderItems.push({
            menu_item_id: menuItem.id,
            quantity: item.quantity,
            price: menuItem.price
          });

          processedItems++;
          if (processedItems === items.length) {
            createOrder();
          }
        });
      });
    });

    function createOrder() {
      db.run(`
        INSERT INTO orders (user_id, restaurant_id, total_amount, payment_method_id, status)
        VALUES (?, ?, ?, ?, ?)
      `, [req.user.id, restaurant_id, totalAmount, payment_method_id || null, 'pending'], function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: 'Failed to create order' });
        }

        const orderId = this.lastID;
        let itemsProcessed = 0;

        orderItems.forEach((item) => {
          db.run(`
            INSERT INTO order_items (order_id, menu_item_id, quantity, price)
            VALUES (?, ?, ?, ?)
          `, [orderId, item.menu_item_id, item.quantity, item.price], (err) => {
            if (err) {
              db.run('ROLLBACK');
              return res.status(500).json({ error: 'Failed to add order items' });
            }

            itemsProcessed++;
            if (itemsProcessed === orderItems.length) {
              db.run('COMMIT');
              res.status(201).json({
                message: 'Order created successfully',
                order_id: orderId,
                total_amount: totalAmount,
                status: 'pending'
              });
            }
          });
        });
      });
    }
  });
});

router.get('/', authenticateToken, requirePermission('create_order'), countryAccessControl, (req, res) => {
  const db = getDb();
  let query, params;

  if (req.user.role === 'admin') {
    query = `
      SELECT o.*, r.name as restaurant_name, c.name as country_name,
             u.username as user_name
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      JOIN countries c ON r.country_id = c.id
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
    `;
    params = [];
  } else {
    query = `
      SELECT o.*, r.name as restaurant_name, c.name as country_name,
             u.username as user_name
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      JOIN countries c ON r.country_id = c.id
      JOIN users u ON o.user_id = u.id
      WHERE r.country_id = ?
      ORDER BY o.created_at DESC
    `;
    params = [req.userCountryId];
  }

  db.all(query, params, (err, orders) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ orders });
  });
});

router.get('/:id', authenticateToken, requirePermission('create_order'), countryAccessControl, (req, res) => {
  const { id } = req.params;
  const db = getDb();
  let query, params;

  if (req.user.role === 'admin') {
    query = `
      SELECT o.*, r.name as restaurant_name, c.name as country_name,
             u.username as user_name
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      JOIN countries c ON r.country_id = c.id
      JOIN users u ON o.user_id = u.id
      WHERE o.id = ?
    `;
    params = [id];
  } else {
    query = `
      SELECT o.*, r.name as restaurant_name, c.name as country_name,
             u.username as user_name
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      JOIN countries c ON r.country_id = c.id
      JOIN users u ON o.user_id = u.id
      WHERE o.id = ? AND r.country_id = ?
    `;
    params = [id, req.userCountryId];
  }

  db.get(query, params, (err, order) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    db.all(`
      SELECT oi.*, m.name as item_name, m.description
      FROM order_items oi
      JOIN menu_items m ON oi.menu_item_id = m.id
      WHERE oi.order_id = ?
    `, [id], (err, orderItems) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      res.json({
        order: { ...order, items: orderItems }
      });
    });
  });
});

router.patch('/:id/cancel', authenticateToken, requirePermission('cancel_order'), countryAccessControl, (req, res) => {
  const { id } = req.params;
  const db = getDb();
  let query, params;

  if (req.user.role === 'admin') {
    query = `
      SELECT o.*, r.country_id
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      WHERE o.id = ?
    `;
    params = [id];
  } else {
    query = `
      SELECT o.*, r.country_id
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      WHERE o.id = ? AND r.country_id = ?
    `;
    params = [id, req.userCountryId];
  }

  db.get(query, params, (err, order) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ error: 'Only pending orders can be cancelled' });
    }

    db.run(`
      UPDATE orders SET status = 'cancelled' WHERE id = ?
    `, [id], (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to cancel order' });
      }

      res.json({
        message: 'Order cancelled successfully',
        order_id: id,
        status: 'cancelled'
      });
    });
  });
});

router.patch('/:id/checkout', authenticateToken, requirePermission('checkout'), countryAccessControl, (req, res) => {
  const { id } = req.params;
  const { payment_method_id } = req.body;

  if (!payment_method_id) {
    return res.status(400).json({ error: 'Payment method is required' });
  }

  const db = getDb();
  let query, params;

  if (req.user.role === 'admin') {
    query = `
      SELECT o.*, r.country_id
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      WHERE o.id = ?
    `;
    params = [id];
  } else {
    query = `
      SELECT o.*, r.country_id
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      WHERE o.id = ? AND r.country_id = ?
    `;
    params = [id, req.userCountryId];
  }

  db.get(query, params, (err, order) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ error: 'Only pending orders can be checked out' });
    }

    db.run(`
      UPDATE orders SET status = 'paid', payment_method_id = ? WHERE id = ?
    `, [payment_method_id, id], (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to checkout order' });
      }

      res.json({
        message: 'Order checked out successfully',
        order_id: id,
        status: 'paid'
      });
    });
  });
});

module.exports = router; 