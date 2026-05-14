const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authMiddleware, isAdmin } = require('../middleware/auth');

// Categories
router.get('/categories', authMiddleware, async (req, res) => {
  const [rows] = await db.query('SELECT * FROM categories ORDER BY name ASC');
  res.json({ success: true, data: rows });
});
router.post('/categories', authMiddleware, isAdmin, async (req, res) => {
  const { name, description } = req.body;
  const [result] = await db.query('INSERT INTO categories (name, description) VALUES (?, ?)', [name, description]);
  res.json({ success: true, id: result.insertId });
});

// Units
router.get('/units', authMiddleware, async (req, res) => {
  const [rows] = await db.query('SELECT * FROM units ORDER BY name ASC');
  res.json({ success: true, data: rows });
});
router.post('/units', authMiddleware, isAdmin, async (req, res) => {
  const { name, short_name } = req.body;
  const [result] = await db.query('INSERT INTO units (name, short_name) VALUES (?, ?)', [name, short_name]);
  res.json({ success: true, id: result.insertId });
});

// Customers
router.get('/customers', authMiddleware, async (req, res) => {
  const [rows] = await db.query('SELECT * FROM customers ORDER BY name ASC');
  res.json({ success: true, data: rows });
});
router.post('/customers', authMiddleware, async (req, res) => {
  const { name, phone, email, address } = req.body;
  const [result] = await db.query('INSERT INTO customers (name, phone, email, address) VALUES (?, ?, ?, ?)', [name, phone, email, address]);
  res.json({ success: true, id: result.insertId });
});

// Suppliers
router.get('/suppliers', authMiddleware, async (req, res) => {
  const [rows] = await db.query('SELECT * FROM suppliers ORDER BY name ASC');
  res.json({ success: true, data: rows });
});
router.post('/suppliers', authMiddleware, isAdmin, async (req, res) => {
  const { name, contact_person, phone, email, address } = req.body;
  const [result] = await db.query('INSERT INTO suppliers (name, contact_person, phone, email, address) VALUES (?, ?, ?, ?, ?)', [name, contact_person, phone, email, address]);
  res.json({ success: true, id: result.insertId });
});

module.exports = router;
