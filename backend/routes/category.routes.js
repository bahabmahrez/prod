
const express = require('express');
const {
    createCategory,
    getAllCategories,
    getCategoryById,
    updateCategory,

} = require('../controllers/category.controller');
const { protect, authorize, checkUser } = require('../middleware/auth.middleware');

const router = express.Router();

router.route('/')
    .get(protect , getAllCategories)
    .post(protect, authorize('admin'), createCategory);

router.route('/:id')
    .get(protect, getCategoryById)
    .put(protect, authorize('admin'), updateCategory);


module.exports = router;