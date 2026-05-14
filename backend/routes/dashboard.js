const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authMiddleware, isAdmin } = require('../middleware/auth');

// GET dashboard summary stats
router.get('/summary', authMiddleware, async (req, res) => {
  try {
    const [[{ totalProducts }]] = await db.query('SELECT COUNT(*) AS totalProducts FROM products');
    const [[{ totalStock }]] = await db.query('SELECT SUM(current_stock) AS totalStock FROM stock');
    const [[{ totalPurchaseAmount }]] = await db.query('SELECT COALESCE(SUM(total_amount), 0) AS totalPurchaseAmount FROM purchase_head');
    const [[{ totalSaleAmount }]] = await db.query('SELECT COALESCE(SUM(total_amount), 0) AS totalSaleAmount FROM sales_head');
    const [[{ totalPurchases }]] = await db.query('SELECT COUNT(*) AS totalPurchases FROM purchase_head');
    const [[{ totalSales }]] = await db.query('SELECT COUNT(*) AS totalSales FROM sales_head');

    // Low stock count and products (threshold 10)
    const [[{ lowStockCount }]] = await db.query('SELECT COUNT(*) AS lowStockCount FROM stock WHERE current_stock <= 10');
    const [lowStockProducts] = await db.query(`
      SELECT p.id, p.product_name AS name, s.current_stock AS stock_quantity, u.name AS unit
      FROM stock s
      JOIN products p ON s.product_id = p.id
      LEFT JOIN units u ON p.unit_id = u.id
      WHERE s.current_stock <= 10
      ORDER BY s.current_stock ASC LIMIT 5
    `);

    // Recent Sales
    const [recentSales] = await db.query(`
      SELECT sh.id, sh.sale_date, sh.total_amount, c.name AS customer_name,
             (SELECT p.product_name FROM sales_details sd JOIN products p ON sd.product_id = p.id WHERE sd.sale_id = sh.id LIMIT 1) AS product_name,
             (SELECT sd.quantity FROM sales_details sd WHERE sd.sale_id = sh.id LIMIT 1) AS quantity
      FROM sales_head sh
      LEFT JOIN customers c ON sh.customer_id = c.id
      ORDER BY sh.sale_date DESC, sh.id DESC LIMIT 5
    `);

    // Monthly sales (last 6 months)
    const [monthlySales] = await db.query(`
      SELECT DATE_FORMAT(sale_date, '%b %Y') AS month, SUM(total_amount) AS total 
      FROM sales_head 
      WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY YEAR(sale_date), MONTH(sale_date)
      ORDER BY YEAR(sale_date), MONTH(sale_date)
    `);

    // Monthly purchases
    const [monthlyPurchases] = await db.query(`
      SELECT DATE_FORMAT(purchase_date, '%b %Y') AS month, SUM(total_amount) AS total 
      FROM purchase_head 
      WHERE purchase_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY YEAR(purchase_date), MONTH(purchase_date)
      ORDER BY YEAR(purchase_date), MONTH(purchase_date)
    `);

    // Top selling products
    const [topProducts] = await db.query(`
      SELECT p.product_name AS name, SUM(sd.quantity) AS total_sold
      FROM sales_details sd 
      JOIN products p ON sd.product_id = p.id
      GROUP BY sd.product_id ORDER BY total_sold DESC LIMIT 5
    `);

    const responseData = {
      totalProducts,
      totalStock: totalStock || 0,
      totalPurchaseAmount: req.user.role === 'admin' ? totalPurchaseAmount : null,
      totalSaleAmount,
      totalPurchases,
      totalSales,
      lowStockCount,
      lowStockProducts,
      recentSales,
      profit: req.user.role === 'admin' ? totalSaleAmount - totalPurchaseAmount : null,
      monthlySales,
      monthlyPurchases: req.user.role === 'admin' ? monthlyPurchases : [],
      topProducts,
    };

    res.json({ success: true, data: responseData });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET stock inventory list
router.get('/stock', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.product_name, p.sku, s.current_stock, u.name AS unit_name
       FROM products p
       JOIN stock s ON p.id = s.product_id
       LEFT JOIN units u ON p.unit_id = u.id
       ORDER BY s.current_stock ASC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
