const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const ProductController = require('../controllers/productController');
const { OrderController, CategoryController, CustomerController, InventoryController, ReportsController } = require('../controllers/otherControllers');
const { authMiddleware, guestMiddleware } = require('../middleware/auth');
const { upload, categoryUpload } = require('../middleware/upload');

// ==================== AUTH ROUTES ====================
router.get('/login', guestMiddleware, AdminController.getLogin);
router.post('/login', guestMiddleware, AdminController.postLogin);
router.get('/logout', AdminController.logout);

// ==================== DASHBOARD ====================
router.get('/dashboard', authMiddleware, AdminController.getDashboard);
router.get('/', authMiddleware, (req, res) => res.redirect('/admin/dashboard'));

// ==================== PRODUCT ROUTES ====================
router.get('/products', authMiddleware, ProductController.index);
router.get('/products/add', authMiddleware, ProductController.getAdd);
router.post('/products/add', authMiddleware, upload.array('images', 5), ProductController.postAdd);
router.get('/products/edit/:id', authMiddleware, ProductController.getEdit);
router.post('/products/edit/:id', authMiddleware, upload.array('images', 5), ProductController.postEdit);
router.delete('/products/delete/:id', authMiddleware, ProductController.delete);
router.delete('/products/image/:imageId', authMiddleware, ProductController.deleteImage);
router.get('/products/barcode', authMiddleware, ProductController.barcodePage);

// ==================== CATEGORY ROUTES ====================
router.get('/categories', authMiddleware, CategoryController.index);
router.post('/categories', authMiddleware, categoryUpload.single('image'), CategoryController.store);
router.put('/categories/:id', authMiddleware, CategoryController.update);
router.delete('/categories/:id', authMiddleware, CategoryController.delete);

// ==================== ORDER ROUTES ====================
router.get('/orders', authMiddleware, OrderController.index);
router.get('/orders/:id', authMiddleware, OrderController.view);
router.post('/orders/:id/status', authMiddleware, OrderController.updateStatus);
router.get('/orders/:id/invoice', authMiddleware, OrderController.invoice);

// ==================== CUSTOMER ROUTES ====================
router.get('/customers', authMiddleware, CustomerController.index);
router.get('/customers/:id', authMiddleware, CustomerController.view);

// ==================== INVENTORY ROUTES ====================
router.get('/inventory', authMiddleware, InventoryController.index);
router.post('/inventory/:id/stock', authMiddleware, InventoryController.updateStock);

// ==================== REPORTS ROUTES ====================
router.get('/reports', authMiddleware, ReportsController.index);

module.exports = router;
