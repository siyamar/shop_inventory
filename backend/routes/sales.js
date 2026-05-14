const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authMiddleware, isAdmin } = require('../middleware/auth');

// GET all sales (Headers only)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const query = `
      SELECT sh.*, c.name AS customer_name, u.name AS user_name 
      FROM sales_head sh
      LEFT JOIN customers c ON sh.customer_id = c.id
      LEFT JOIN users u ON sh.user_id = u.id
      ORDER BY sh.sale_date DESC, sh.id DESC
    `;
    const [rows] = await db.query(query);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET sale details
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [head] = await db.query('SELECT * FROM sales_head WHERE id = ?', [req.params.id]);
    if (head.length === 0) return res.status(404).json({ success: false, message: 'Sale not found.' });

    const [details] = await db.query(`
      SELECT sd.*, p.product_name, p.sku 
      FROM sales_details sd
      JOIN products p ON sd.product_id = p.id
      WHERE sd.sale_id = ?
    `, [req.params.id]);

    res.json({ success: true, data: { ...head[0], items: details } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST create sale (Invoice)
router.post('/', authMiddleware, async (req, res) => {
  const { invoice_no, customer_id, sale_date, total_amount, discount, tax_amount, paid_amount, payment_method, note, items } = req.body;
  
  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'No items in sale.' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Insert into sales_head
    const [headResult] = await conn.query(
      `INSERT INTO sales_head (invoice_no, customer_id, user_id, total_amount, discount, tax_amount, paid_amount, payment_method, sale_date, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [invoice_no, customer_id || null, req.user.id, total_amount, discount || 0, tax_amount || 0, paid_amount || 0, payment_method || 'cash', sale_date, note]
    );
    const saleId = headResult.insertId;

    // 2. Insert items and update stock
    for (const item of items) {
      // Check stock availability
      const [stockRows] = await conn.query('SELECT current_stock FROM stock WHERE product_id = ?', [item.product_id]);
      if (stockRows.length === 0 || stockRows[0].current_stock < item.quantity) {
        throw new Error(`Insufficient stock for product ID: ${item.product_id}`);
      }

      // Insert details
      await conn.query(
        `INSERT INTO sales_details (sale_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)`,
        [saleId, item.product_id, item.quantity, item.unit_price]
      );

      // Decrease stock
      await conn.query(
        'UPDATE stock SET current_stock = current_stock - ? WHERE product_id = ?',
        [item.quantity, item.product_id]
      );
    }

    await conn.commit();
    conn.release();
    res.status(201).json({ success: true, message: 'Sale recorded successfully.', sale_id: saleId });
  } catch (err) {
    await conn.rollback();
    conn.release();
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE sale (Restores stock)
router.delete('/:id', authMiddleware, isAdmin, async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Get items to restore stock
    const [items] = await conn.query('SELECT product_id, quantity FROM sales_details WHERE sale_id = ?', [req.params.id]);
    
    for (const item of items) {
      await conn.query('UPDATE stock SET current_stock = current_stock + ? WHERE product_id = ?', [item.quantity, item.product_id]);
    }

    // Delete head (cascade will delete details)
    await conn.query('DELETE FROM sales_head WHERE id = ?', [req.params.id]);

    await conn.commit();
    conn.release();
    res.json({ success: true, message: 'Sale deleted and stock restored.' });
  } catch (err) {
    await conn.rollback();
    conn.release();
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
