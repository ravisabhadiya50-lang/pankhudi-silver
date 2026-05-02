const db = require('../config/db');
const fs = require('fs');
const path = require('path');

const ProductController = {
  // GET All Products
  index: async (req, res) => {
    try {
      const { search = '', category = '', status = '', page = 1 } = req.query;
      const limit = 15;
      const offset = (page - 1) * limit;
      let where = ['1=1'];
      let params = [];

      if (search) { where.push('(p.name LIKE ? OR p.sku LIKE ? OR p.barcode LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
      if (category) { where.push('p.category_id = ?'); params.push(category); }
      if (status !== '') { where.push('p.is_active = ?'); params.push(status); }

      const whereStr = where.join(' AND ');
      const [[{ total }]] = await db.query(`SELECT COUNT(*) as total FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE ${whereStr}`, params);
      const [products] = await db.query(
        `SELECT p.*, c.name as category_name, 
         (SELECT image_path FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1) as primary_image
         FROM products p LEFT JOIN categories c ON p.category_id = c.id 
         WHERE ${whereStr} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );
      const [categories] = await db.query('SELECT * FROM categories WHERE is_active = 1 ORDER BY name');

      res.render('pages/products/index', {
        title: 'Products', admin: req.admin, products, categories,
        search, category, status, active: 'products',
        currentPage: +page, totalPages: Math.ceil(total / limit), total
      });
    } catch (err) {
      console.error(err);
      res.render('pages/error', { title: 'Error', message: err.message });
    }
  },

  // GET Add Product Form
  getAdd: async (req, res) => {
    const [categories] = await db.query('SELECT * FROM categories WHERE is_active = 1 ORDER BY name');
    res.render('pages/products/form', { title: 'Add Product', admin: req.admin, categories, product: null, images: [], active: 'products' });
  },

  // POST Add Product
  postAdd: async (req, res) => {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const { name, sku, barcode, category_id, description, price, discount_price, stock, low_stock_threshold, material, purity, is_active, is_featured } = req.body;
      const [result] = await conn.query(
        `INSERT INTO products (name, sku, barcode, category_id, description, price, discount_price, stock, low_stock_threshold, material, purity, is_active, is_featured) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, sku, barcode || null, category_id || null, description, price, discount_price || null, stock, low_stock_threshold || 5, material, purity, is_active ? 1 : 0, is_featured ? 1 : 0]
      );
      const productId = result.insertId;

      if (req.files && req.files.length > 0) {
        for (let i = 0; i < req.files.length; i++) {
          const file = req.files[i];
          await conn.query(
            'INSERT INTO product_images (product_id, image_path, is_primary, sort_order) VALUES (?, ?, ?, ?)',
            [productId, '/uploads/products/' + file.filename, i === 0 ? 1 : 0, i]
          );
        }
      }

      await conn.query(
        'INSERT INTO inventory_logs (product_id, type, quantity, previous_stock, new_stock, reference, admin_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [productId, 'in', stock, 0, stock, 'Initial stock', req.admin.id]
      );

      await conn.commit();
      res.redirect('/admin/products?success=Product added successfully');
    } catch (err) {
      await conn.rollback();
      console.error(err);
      const [categories] = await db.query('SELECT * FROM categories WHERE is_active = 1 ORDER BY name');
      res.render('pages/products/form', { title: 'Add Product', admin: req.admin, categories, product: null, images: [], active: 'products', error: err.message });
    } finally { conn.release(); }
  },

  // GET Edit Product
  getEdit: async (req, res) => {
    try {
      const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
      if (!rows.length) return res.redirect('/admin/products');
      const [categories] = await db.query('SELECT * FROM categories WHERE is_active = 1 ORDER BY name');
      const [images] = await db.query('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order', [req.params.id]);
      res.render('pages/products/form', { title: 'Edit Product', admin: req.admin, categories, product: rows[0], images, active: 'products' });
    } catch (err) {
      res.render('pages/error', { title: 'Error', message: err.message });
    }
  },

  // POST Edit Product
  postEdit: async (req, res) => {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const { name, sku, barcode, category_id, description, price, discount_price, stock, low_stock_threshold, material, purity, is_active, is_featured } = req.body;
      const [prev] = await conn.query('SELECT stock FROM products WHERE id = ?', [req.params.id]);
      const prevStock = prev[0]?.stock || 0;

      await conn.query(
        `UPDATE products SET name=?, sku=?, barcode=?, category_id=?, description=?, price=?, discount_price=?, stock=?, low_stock_threshold=?, material=?, purity=?, is_active=?, is_featured=?, updated_at=NOW() WHERE id=?`,
        [name, sku, barcode || null, category_id || null, description, price, discount_price || null, stock, low_stock_threshold || 5, material, purity, is_active ? 1 : 0, is_featured ? 1 : 0, req.params.id]
      );

      if (req.files && req.files.length > 0) {
        const [existingImages] = await conn.query('SELECT COUNT(*) as cnt FROM product_images WHERE product_id = ?', [req.params.id]);
        for (let i = 0; i < req.files.length; i++) {
          const file = req.files[i];
          await conn.query(
            'INSERT INTO product_images (product_id, image_path, is_primary, sort_order) VALUES (?, ?, ?, ?)',
            [req.params.id, '/uploads/products/' + file.filename, existingImages[0].cnt === 0 && i === 0 ? 1 : 0, existingImages[0].cnt + i]
          );
        }
      }

      if (+stock !== prevStock) {
        const diff = +stock - prevStock;
        await conn.query(
          'INSERT INTO inventory_logs (product_id, type, quantity, previous_stock, new_stock, reference, admin_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [req.params.id, diff > 0 ? 'in' : 'adjustment', Math.abs(diff), prevStock, stock, 'Manual update', req.admin.id]
        );
      }

      await conn.commit();
      res.redirect('/admin/products?success=Product updated successfully');
    } catch (err) {
      await conn.rollback();
      const [categories] = await db.query('SELECT * FROM categories WHERE is_active = 1 ORDER BY name');
      const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
      const [images] = await db.query('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order', [req.params.id]);
      res.render('pages/products/form', { title: 'Edit Product', admin: req.admin, categories, product: rows[0], images, active: 'products', error: err.message });
    } finally { conn.release(); }
  },

  // DELETE Product
  delete: async (req, res) => {
    try {
      const [images] = await db.query('SELECT * FROM product_images WHERE product_id = ?', [req.params.id]);
      for (const img of images) {
        const filePath = path.join(__dirname, '../public', img.image_path);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
      await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
      res.json({ success: true, message: 'Product deleted successfully' });
    } catch (err) {
      res.json({ success: false, message: err.message });
    }
  },

  // DELETE Product Image
  deleteImage: async (req, res) => {
    try {
      const [rows] = await db.query('SELECT * FROM product_images WHERE id = ?', [req.params.imageId]);
      if (rows.length) {
        const filePath = path.join(__dirname, '../public', rows[0].image_path);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        await db.query('DELETE FROM product_images WHERE id = ?', [req.params.imageId]);
      }
      res.json({ success: true });
    } catch (err) {
      res.json({ success: false, message: err.message });
    }
  },

  // GET Barcode Page
  barcodePage: async (req, res) => {
    const [products] = await db.query('SELECT id, name, sku, barcode FROM products WHERE is_active = 1 ORDER BY name');
    res.render('pages/products/barcode', { title: 'Barcode Generator', admin: req.admin, products, active: 'products' });
  },

  // API Get All Active Products
  apiIndex: async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT p.id, p.name, p.sku, p.description, p.price, p.discount_price, p.stock, p.material, p.purity, p.is_featured,
         c.name as category_name,
         (SELECT image_path FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1) as primary_image
         FROM products p LEFT JOIN categories c ON p.category_id = c.id 
         WHERE p.is_active = 1 ORDER BY p.created_at DESC`
      );
      const products = rows.map(p => {
        const currentPrice = p.discount_price != null ? Number(p.discount_price) : Number(p.price);
        const originalPrice = p.discount_price != null ? Number(p.price) : Number(p.price);
        return {
          id: p.id,
          name: p.name,
          category: p.category_name || 'Other',
          price: Number(currentPrice) || 0,
          original: Number(originalPrice) || 0,
          stock: Number(p.stock) || 0,
          image: p.primary_image || null,
          icon: '💍', // default icon
          badge: p.is_featured ? 'new' : (p.discount_price ? 'sale' : null),
          desc: p.description
        };
      });
      res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.json({ products });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
};

module.exports = ProductController;
