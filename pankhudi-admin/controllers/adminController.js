const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const AdminController = {
  // GET Login Page
  getLogin: (req, res) => {
    res.render('pages/login', { title: 'Admin Login', error: null });
  },

  // POST Login
  postLogin: async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.render('pages/login', { title: 'Admin Login', error: 'Email and password are required.' });
    }
    try {
      const [rows] = await db.query('SELECT * FROM admins WHERE email = ? AND is_active = 1', [email]);
      if (!rows.length) {
        console.error('❌ Admin not found:', email);
        return res.render('pages/login', { title: 'Admin Login', error: 'Invalid email or password.' });
      }
      const admin = rows[0];
      const trimmedPassword = password.trim();
      console.log('🔍 Login debug:', {
        email,
        passwordLength: password.length,
        trimmedLength: trimmedPassword.length,
        dbPasswordLength: admin.password ? admin.password.length : 0,
        dbPassword: admin.password,
      });
      const match = await bcrypt.compare(trimmedPassword, admin.password);
      console.log('✅ Password match:', match);
      if (!match) {
        console.error('❌ Password mismatch for:', email);
        return res.render('pages/login', { title: 'Admin Login', error: 'Invalid email or password.' });
      }
      await db.query('UPDATE admins SET last_login = NOW() WHERE id = ?', [admin.id]);
      const token = jwt.sign(
        { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );
      res.cookie('adminToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 8 * 60 * 60 * 1000
      });
      res.redirect('/admin/dashboard');
    } catch (err) {
      console.error(err);
      res.render('pages/login', { title: 'Admin Login', error: 'Server error. Please try again.' });
    }
  },

  // GET Logout
  logout: (req, res) => {
    res.clearCookie('adminToken');
    res.redirect('/admin/login');
  },

  // GET Dashboard
  getDashboard: async (req, res) => {
    try {
      const [[{ totalProducts }]] = await db.query('SELECT COUNT(*) as totalProducts FROM products WHERE is_active = 1');
      const [[{ totalOrders }]] = await db.query('SELECT COUNT(*) as totalOrders FROM orders');
      const [[{ totalRevenue }]] = await db.query("SELECT COALESCE(SUM(total), 0) as totalRevenue FROM orders WHERE payment_status = 'paid'");
      const [[{ totalCustomers }]] = await db.query('SELECT COUNT(*) as totalCustomers FROM customers WHERE is_active = 1');
      const [lowStockProducts] = await db.query(
        'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.stock <= p.low_stock_threshold AND p.is_active = 1 ORDER BY p.stock ASC LIMIT 5'
      );
      const [recentOrders] = await db.query(
        'SELECT o.*, COUNT(oi.id) as item_count FROM orders o LEFT JOIN order_items oi ON o.id = oi.order_id GROUP BY o.id ORDER BY o.created_at DESC LIMIT 8'
      );
      const [monthlySales] = await db.query(`
        SELECT DATE_FORMAT(created_at, '%b') as month, 
               MONTH(created_at) as month_num,
               COALESCE(SUM(total), 0) as revenue,
               COUNT(*) as orders
        FROM orders 
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
        GROUP BY MONTH(created_at), DATE_FORMAT(created_at, '%b')
        ORDER BY month_num ASC
      `);
      const [topProducts] = await db.query(`
        SELECT p.name, p.sku, SUM(oi.quantity) as sold, SUM(oi.subtotal) as revenue
        FROM order_items oi JOIN products p ON oi.product_id = p.id
        GROUP BY oi.product_id ORDER BY sold DESC LIMIT 5
      `);

      res.render('pages/dashboard', {
        title: 'Dashboard',
        admin: req.admin,
        totalProducts, totalOrders, totalRevenue, totalCustomers,
        lowStockProducts, recentOrders, monthlySales, topProducts,
        active: 'dashboard'
      });
    } catch (err) {
      console.error(err);
      res.render('pages/error', { title: 'Error', message: err.message });
    }
  }
};

module.exports = AdminController;
