const db = require('../config/db');

// ==================== ORDER CONTROLLER ====================
const OrderController = {
  index: async (req, res) => {
    try {
      const { search = '', status = '', page = 1 } = req.query;
      const limit = 15; const offset = (page - 1) * limit;
      let where = ['1=1']; let params = [];
      if (search) { where.push('(o.order_number LIKE ? OR o.customer_name LIKE ? OR o.customer_email LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
      if (status) { where.push('o.order_status = ?'); params.push(status); }
      const whereStr = where.join(' AND ');
      const [[{ total }]] = await db.query(`SELECT COUNT(*) as total FROM orders o WHERE ${whereStr}`, params);
      const [orders] = await db.query(
        `SELECT o.*, COUNT(oi.id) as item_count FROM orders o LEFT JOIN order_items oi ON o.id = oi.order_id WHERE ${whereStr} GROUP BY o.id ORDER BY o.created_at DESC LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );
      res.render('pages/orders/index', { title: 'Orders', admin: req.admin, orders, search, status, active: 'orders', currentPage: +page, totalPages: Math.ceil(total / limit), total });
    } catch (err) { res.render('pages/error', { title: 'Error', message: err.message }); }
  },

  view: async (req, res) => {
    try {
      const [rows] = await db.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
      if (!rows.length) return res.redirect('/admin/orders');
      const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
      res.render('pages/orders/view', { title: 'Order Details', admin: req.admin, order: rows[0], items, active: 'orders' });
    } catch (err) { res.render('pages/error', { title: 'Error', message: err.message }); }
  },

  updateStatus: async (req, res) => {
    try {
      const { order_status, payment_status } = req.body;
      await db.query('UPDATE orders SET order_status = ?, payment_status = ?, updated_at = NOW() WHERE id = ?', [order_status, payment_status, req.params.id]);
      res.json({ success: true, message: 'Order status updated' });
    } catch (err) { res.json({ success: false, message: err.message }); }
  },

  invoice: async (req, res) => {
    try {
      const [rows] = await db.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
      if (!rows.length) return res.redirect('/admin/orders');
      const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
      res.render('pages/orders/invoice', { title: 'Invoice', admin: req.admin, order: rows[0], items, layout: false });
    } catch (err) { res.render('pages/error', { title: 'Error', message: err.message }); }
  }
};

// ==================== CATEGORY CONTROLLER ====================
const CategoryController = {
  index: async (req, res) => {
    try {
      const [categories] = await db.query('SELECT c.*, COUNT(p.id) as product_count FROM categories c LEFT JOIN products p ON c.id = p.category_id GROUP BY c.id ORDER BY c.sort_order, c.name');
      res.render('pages/categories/index', { title: 'Categories', admin: req.admin, categories, active: 'categories' });
    } catch (err) { res.render('pages/error', { title: 'Error', message: err.message }); }
  },

  store: async (req, res) => {
    try {
      const { name, description, sort_order, is_active } = req.body;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const image = req.file ? '/uploads/categories/' + req.file.filename : null;
      await db.query('INSERT INTO categories (name, slug, description, image, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
        [name, slug, description, image, sort_order || 0, is_active ? 1 : 0]);
      res.json({ success: true, message: 'Category created successfully' });
    } catch (err) { res.json({ success: false, message: err.message }); }
  },

  update: async (req, res) => {
    try {
      const { name, description, sort_order, is_active } = req.body;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      await db.query('UPDATE categories SET name=?, slug=?, description=?, sort_order=?, is_active=?, updated_at=NOW() WHERE id=?',
        [name, slug, description, sort_order || 0, is_active ? 1 : 0, req.params.id]);
      res.json({ success: true, message: 'Category updated successfully' });
    } catch (err) { res.json({ success: false, message: err.message }); }
  },

  delete: async (req, res) => {
    try {
      const [[{ cnt }]] = await db.query('SELECT COUNT(*) as cnt FROM products WHERE category_id = ?', [req.params.id]);
      if (cnt > 0) return res.json({ success: false, message: `Cannot delete. ${cnt} products are assigned to this category.` });
      await db.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
      res.json({ success: true, message: 'Category deleted successfully' });
    } catch (err) { res.json({ success: false, message: err.message }); }
  },

  apiIndex: async (req, res) => {
    try {
      const [categories] = await db.query('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order, name');
      res.json({ categories });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
};

// ==================== CUSTOMER CONTROLLER ====================
const CustomerController = {
  index: async (req, res) => {
    try {
      const { search = '', page = 1 } = req.query;
      const limit = 15; const offset = (page - 1) * limit;
      let where = ['1=1']; let params = [];
      if (search) { where.push('(name LIKE ? OR email LIKE ? OR phone LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
      const whereStr = where.join(' AND ');
      const [[{ total }]] = await db.query(`SELECT COUNT(*) as total FROM customers WHERE ${whereStr}`, params);
      const [customers] = await db.query(
        `SELECT c.*, COUNT(o.id) as order_count, COALESCE(SUM(o.total), 0) as total_spent FROM customers c LEFT JOIN orders o ON c.id = o.customer_id WHERE ${whereStr} GROUP BY c.id ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );
      res.render('pages/customers/index', { title: 'Customers', admin: req.admin, customers, search, active: 'customers', currentPage: +page, totalPages: Math.ceil(total / limit), total });
    } catch (err) { res.render('pages/error', { title: 'Error', message: err.message }); }
  },

  view: async (req, res) => {
    try {
      const [rows] = await db.query('SELECT * FROM customers WHERE id = ?', [req.params.id]);
      if (!rows.length) return res.redirect('/admin/customers');
      const [orders] = await db.query('SELECT o.*, COUNT(oi.id) as item_count FROM orders o LEFT JOIN order_items oi ON o.id = oi.order_id WHERE o.customer_id = ? GROUP BY o.id ORDER BY o.created_at DESC', [req.params.id]);
      res.render('pages/customers/view', { title: 'Customer Details', admin: req.admin, customer: rows[0], orders, active: 'customers' });
    } catch (err) { res.render('pages/error', { title: 'Error', message: err.message }); }
  }
};

// ==================== INVENTORY CONTROLLER ====================
const InventoryController = {
  index: async (req, res) => {
    try {
      const [products] = await db.query(
        `SELECT p.*, c.name as category_name, 
         (SELECT image_path FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1) as primary_image
         FROM products p LEFT JOIN categories c ON p.category_id = c.id 
         WHERE p.is_active = 1 ORDER BY p.stock ASC`
      );
      const [logs] = await db.query(
        `SELECT il.*, p.name as product_name, a.name as admin_name FROM inventory_logs il 
         LEFT JOIN products p ON il.product_id = p.id 
         LEFT JOIN admins a ON il.admin_id = a.id 
         ORDER BY il.created_at DESC LIMIT 50`
      );
      const lowStock = products.filter(p => p.stock <= p.low_stock_threshold);
      res.render('pages/inventory/index', { title: 'Inventory', admin: req.admin, products, logs, lowStock, active: 'inventory' });
    } catch (err) { res.render('pages/error', { title: 'Error', message: err.message }); }
  },

  updateStock: async (req, res) => {
    try {
      const { quantity, type, notes } = req.body;
      const [rows] = await db.query('SELECT stock FROM products WHERE id = ?', [req.params.id]);
      if (!rows.length) return res.json({ success: false, message: 'Product not found' });
      const prevStock = rows[0].stock;
      let newStock = prevStock;
      if (type === 'in') newStock = prevStock + +quantity;
      else if (type === 'out') newStock = Math.max(0, prevStock - +quantity);
      else newStock = +quantity;
      await db.query('UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?', [newStock, req.params.id]);
      await db.query(
        'INSERT INTO inventory_logs (product_id, type, quantity, previous_stock, new_stock, notes, admin_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [req.params.id, type, +quantity, prevStock, newStock, notes, req.admin.id]
      );
      res.json({ success: true, newStock, message: 'Stock updated successfully' });
    } catch (err) { res.json({ success: false, message: err.message }); }
  }
};

// ==================== REPORTS CONTROLLER ====================
const ReportsController = {
  index: async (req, res) => {
    try {
      const { from, to, type = 'sales' } = req.query;
      const startDate = from || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
      const endDate = to || new Date().toISOString().split('T')[0];

      const [salesByDay] = await db.query(
        `SELECT DATE(created_at) as date, COUNT(*) as orders, SUM(total) as revenue FROM orders WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY DATE(created_at) ORDER BY date`,
        [startDate, endDate]
      );
      const [topProducts] = await db.query(
        `SELECT p.name, p.sku, SUM(oi.quantity) as sold, SUM(oi.subtotal) as revenue FROM order_items oi JOIN products p ON oi.product_id = p.id JOIN orders o ON oi.order_id = o.id WHERE DATE(o.created_at) BETWEEN ? AND ? GROUP BY oi.product_id ORDER BY sold DESC LIMIT 10`,
        [startDate, endDate]
      );
      const [statusSummary] = await db.query(
        `SELECT order_status, COUNT(*) as count, SUM(total) as total FROM orders WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY order_status`,
        [startDate, endDate]
      );
      const [[summary]] = await db.query(
        `SELECT COUNT(*) as totalOrders, COALESCE(SUM(total), 0) as totalRevenue, COALESCE(AVG(total), 0) as avgOrder FROM orders WHERE DATE(created_at) BETWEEN ? AND ?`,
        [startDate, endDate]
      );

      res.render('pages/reports/index', { title: 'Reports', admin: req.admin, salesByDay, topProducts, statusSummary, summary, startDate, endDate, type, active: 'reports' });
    } catch (err) { res.render('pages/error', { title: 'Error', message: err.message }); }
  }
};

module.exports = { OrderController, CategoryController, CustomerController, InventoryController, ReportsController };
