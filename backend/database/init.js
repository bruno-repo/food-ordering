const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, 'slooze.db');
const db = new sqlite3.Database(dbPath);

async function initializeDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('PRAGMA foreign_keys = ON');

      db.run(`
        CREATE TABLE IF NOT EXISTS countries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE NOT NULL,
          code TEXT UNIQUE NOT NULL
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS roles (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE NOT NULL,
          permissions TEXT NOT NULL
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          role_id INTEGER NOT NULL,
          country_id INTEGER NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (role_id) REFERENCES roles (id),
          FOREIGN KEY (country_id) REFERENCES countries (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS restaurants (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          description TEXT,
          country_id INTEGER NOT NULL,
          address TEXT,
          phone TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (country_id) REFERENCES countries (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS menu_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          restaurant_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          description TEXT,
          price DECIMAL(10,2) NOT NULL,
          category TEXT,
          available BOOLEAN DEFAULT 1,
          FOREIGN KEY (restaurant_id) REFERENCES restaurants (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS payment_methods (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          card_type TEXT NOT NULL,
          last_four TEXT NOT NULL,
          expiry_month INTEGER NOT NULL,
          expiry_year INTEGER NOT NULL,
          is_default BOOLEAN DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          restaurant_id INTEGER NOT NULL,
          status TEXT DEFAULT 'pending',
          total_amount DECIMAL(10,2) NOT NULL,
          payment_method_id INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id),
          FOREIGN KEY (restaurant_id) REFERENCES restaurants (id),
          FOREIGN KEY (payment_method_id) REFERENCES payment_methods (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS order_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id INTEGER NOT NULL,
          menu_item_id INTEGER NOT NULL,
          quantity INTEGER NOT NULL,
          price DECIMAL(10,2) NOT NULL,
          FOREIGN KEY (order_id) REFERENCES orders (id),
          FOREIGN KEY (menu_item_id) REFERENCES menu_items (id)
        )
      `);

      db.run(`
        CREATE TRIGGER IF NOT EXISTS update_order_timestamp 
        AFTER UPDATE ON orders
        BEGIN
          UPDATE orders SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
        END
      `);

      db.run('INSERT OR IGNORE INTO countries (id, name, code) VALUES (1, "India", "IN"), (2, "America", "US")');

      db.run(`
        INSERT OR IGNORE INTO roles (id, name, permissions) VALUES 
        (1, "admin", "all"),
        (2, "manager", "view_restaurants,create_order,checkout,cancel_order"),
        (3, "member", "view_restaurants,create_order")
      `);

      const saltRounds = 10;
      const defaultPassword = 'password123';

      bcrypt.hash(defaultPassword, saltRounds, (err, hash) => {
        if (err) {
          reject(err);
          return;
        }

        db.run(`
          INSERT OR IGNORE INTO users (id, username, password, role_id, country_id) VALUES 
          (1, 'nick_fury', '${hash}', 1, 1),
          (2, 'captain_marvel', '${hash}', 2, 1),
          (3, 'captain_america', '${hash}', 2, 2),
          (4, 'thanos', '${hash}', 3, 1),
          (5, 'thor', '${hash}', 3, 1),
          (6, 'travis', '${hash}', 3, 2)
        `);

        db.run(`
          INSERT OR IGNORE INTO restaurants (id, name, description, country_id, address, phone) VALUES 
          (1, 'Delhi Dhaba', 'Authentic Indian street food', 1, '123 Delhi Street, Mumbai', '+91-1234567890'),
          (2, 'Taj Palace', 'Fine dining Indian cuisine', 1, '456 Palace Road, Delhi', '+91-9876543210'),
          (3, 'NYC Pizza', 'Best pizza in New York', 2, '789 Broadway, NYC', '+1-555-123-4567'),
          (4, 'LA Tacos', 'Authentic Mexican tacos', 2, '321 Sunset Blvd, LA', '+1-555-987-6543')
        `);

        db.run(`
          INSERT OR IGNORE INTO menu_items (id, restaurant_id, name, description, price, category) VALUES 
          (1, 1, 'Butter Chicken', 'Creamy tomato-based curry', 12.99, 'Main Course'),
          (2, 1, 'Naan Bread', 'Soft leavened bread', 2.99, 'Bread'),
          (3, 2, 'Biryani', 'Fragrant rice dish', 18.99, 'Main Course'),
          (4, 3, 'Margherita Pizza', 'Classic tomato and mozzarella', 15.99, 'Pizza'),
          (5, 3, 'Pepperoni Pizza', 'Spicy pepperoni with cheese', 17.99, 'Pizza'),
          (6, 4, 'Beef Tacos', 'Authentic Mexican tacos', 8.99, 'Tacos'),
          (7, 4, 'Chicken Quesadilla', 'Grilled chicken with cheese', 11.99, 'Mexican')
        `);

        db.run(`
          INSERT OR IGNORE INTO payment_methods (id, user_id, card_type, last_four, expiry_month, expiry_year, is_default) VALUES 
          (1, 1, 'Visa', '1234', 12, 2025, 1),
          (2, 2, 'Mastercard', '5678', 10, 2024, 1),
          (3, 3, 'American Express', '9012', 8, 2026, 1)
        `);

        resolve();
      });
    });
  });
}

function getDb() {
  return db;
}

module.exports = { initializeDatabase, getDb }; 