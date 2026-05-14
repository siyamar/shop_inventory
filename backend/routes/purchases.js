const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authMiddleware, isAdmin } = require('../middleware/auth');

// GET all purchases
router.get('/', authMiddleware, async (req, res) => {
  try {
    const query = `
      SELECT ph.*, s.name AS supplier_name, u.name AS user_name 
      FROM purchase_head ph
      LEFT JOIN suppliers s ON ph.supplier_id = s.id
      LEFT JOIN users u ON ph.user_id = u.id
      ORDER BY ph.purchase_date DESC, ph.id DESC
    `;
    const [rows] = await db.query(query);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET purchase details
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [head] = await db.query('SELECT * FROM purchase_head WHERE id = ?', [req.params.id]);
    if (head.length === 0) return res.status(404).json({ success: false, message: 'Purchase not found.' });

    const [details] = await db.query(`
      SELECT pd.*, p.product_name, p.sku 
      FROM purchase_details pd
      JOIN products p ON pd.product_id = p.id
      WHERE pd.purchase_id = ?
    `, [req.params.id]);

    res.json({ success: true, data: { ...head[0], items: details } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST create purchase
router.post('/', authMiddleware, isAdmin, async (req, res) => {
  const { invoice_no, supplier_id, purchase_date, total_amount, discount, paid_amount, note, items } = req.body;
  
  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'No items in purchase.' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Insert into purchase_head
    const [headResult] = await conn.query(
      `INSERT INTO purchase_head (invoice_no, supplier_id, user_id, total_amount, discount, paid_amount, purchase_date, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [invoice_no, supplier_id || null, req.user.id, total_amount, discount || 0, paid_amount || 0, purchase_date, note]
    );
    const purchaseId = headResult.insertId;

    // 2. Insert items and update stock
    for (const item of items) {
      // Insert details
      await conn.query(
        `INSERT INTO purchase_details (purchase_id, product_id, quantity, unit_cost) VALUES (?, ?, ?, ?)`,
        [purchaseId, item.product_id, item.quantity, item.unit_cost]
      );

      // Increase stock
      await conn.query(
        'UPDATE stock SET current_stock = current_stock + ? WHERE product_id = ?',
        [item.quantity, item.product_id]
      );
    }

    await conn.commit();
    conn.release();
    res.status(201).json({ success: true, message: 'Purchase recorded successfully.', purchase_id: purchaseId });
  } catch (err) {
    await conn.rollback();
    conn.release();
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE purchase
router.delete('/:id', authMiddleware, isAdmin, async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [items] = await conn.query('SELECT product_id, quantity FROM purchase_details WHERE purchase_id = ?', [req.params.id]);
    
    for (const item of items) {
      await conn.query('UPDATE stock SET current_stock = current_stock - ? WHERE product_id = ?', [item.quantity, item.product_id]);
    }

    await conn.query('DELETE FROM purchase_head WHERE id = ?', [req.params.id]);

    await conn.commit();
    conn.release();
    res.json({ success: true, message: 'Purchase deleted and stock reverted.' });
  } catch (err) {
    await conn.rollback();
    conn.release();
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
