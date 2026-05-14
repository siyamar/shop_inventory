const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authMiddleware, isAdmin } = require('../middleware/auth');

// GET all products with stock and master data
router.get('/', authMiddleware, async (req, res) => {
  try {
    const query = `
      SELECT p.*, c.name AS category_name, u.name AS unit_name, s.current_stock
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN units u ON p.unit_id = u.id
      LEFT JOIN stock s ON p.id = s.product_id
      ORDER BY p.created_at DESC
    `;
    const [rows] = await db.query(query);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single product
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Product not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST create product
router.post('/', authMiddleware, isAdmin, async (req, res) => {
  const { product_name, category_id, unit_id, brand, sku, purchase_price, sale_price, status } = req.body;
  if (!product_name) return res.status(400).json({ success: false, message: 'Product name is required.' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO products (product_name, category_id, unit_id, brand, sku, purchase_price, sale_price, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [product_name, category_id || null, unit_id || null, brand || null, sku || null, purchase_price || 0, sale_price || 0, status || 'active']
    );
    const productId = result.insertId;

    // Initialize stock record
    await conn.query('INSERT INTO stock (product_id, current_stock) VALUES (?, 0)', [productId]);

    await conn.commit();
    conn.release();

    res.status(201).json({ success: true, message: 'Product created and stock initialized.', id: productId });
  } catch (err) {
    await conn.rollback();
    conn.release();
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT update product
router.put('/:id', authMiddleware, isAdmin, async (req, res) => {
  const { product_name, category_id, unit_id, brand, sku, purchase_price, sale_price, status } = req.body;
  try {
    await db.query(
      `UPDATE products SET product_name=?, category_id=?, unit_id=?, brand=?, sku=?, purchase_price=?, sale_price=?, status=? WHERE id=?`,
      [product_name, category_id || null, unit_id || null, brand || null, sku || null, purchase_price || 0, sale_price || 0, status || 'active', req.params.id]
    );
    res.json({ success: true, message: 'Product updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE product
router.delete('/:id', authMiddleware, isAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Product deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
