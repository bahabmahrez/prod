
const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { protect, authorize, checkUser } = require('../middleware/auth.middleware');
const reviewRouter = require('./review.routes');


router.route('/')
    .get(protect, productController.getAllProducts);

router.route('/:id')
    .get(protect, productController.getProductById)

router.route('/qr/:qrData')
    .get(protect, productController.getProductByQRCode);

router.use('/:productId/reviews', checkUser, reviewRouter);


router.route('/')
    .post(protect, authorize('manufacturer'), productController.createProduct);

router.route('/:id')
    .put(protect, authorize('manufacturer', 'admin'), productController.updateProduct)
    .delete(protect, authorize('manufacturer', 'admin'), productController.deleteProduct);

module.exports = router;