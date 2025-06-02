// routes/product.routes.js
const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { protect, authorize, checkUser } = require('../middleware/auth.middleware'); // Import all
const reviewRouter = require('./review.routes');

// Public routes that benefit from knowing if a user is logged in
router.route('/')
    .get(protect, productController.getAllProducts);// Use checkUser here

router.route('/:id')
    .get(protect, productController.getProductById)  // Use checkUser here for getProductById as well

router.route('/qr/:qrData')
    .get(protect, productController.getProductByQRCode);
// --- Mount the review router for nested routes ---
router.use('/:productId/reviews', checkUser, reviewRouter); // Optional: checkUser if reviews listing changes for logged-in users

// Protected routes for creating/updating/deleting products (by manufacturer/admin)
router.route('/')
    .post(protect, authorize('manufacturer'), productController.createProduct);

router.route('/:id')
    .put(protect, authorize('manufacturer', 'admin'), productController.updateProduct)
    .delete(protect, authorize('manufacturer', 'admin'), productController.deleteProduct);

module.exports = router;