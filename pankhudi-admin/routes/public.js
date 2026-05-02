const express = require('express');
const router = express.Router();
const ProductController = require('../controllers/productController');
const { CategoryController } = require('../controllers/otherControllers');

// ==================== PUBLIC API ROUTES ====================
router.get('/products', ProductController.apiIndex);
router.get('/categories', CategoryController.apiIndex);

module.exports = router;