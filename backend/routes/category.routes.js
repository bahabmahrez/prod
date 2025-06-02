// routes/category.routes.js
const express = require('express');
const {
    createCategory,
    getAllCategories,
    getCategoryById,
    updateCategory,
    // deleteCategory, // Your old code had this, but your service uses updateCategory for toggling status
} = require('../controllers/category.controller');
const { protect, authorize, checkUser } = require('../middleware/auth.middleware'); // <--- ADD checkUser

const router = express.Router();

router.route('/')
    .get(protect , getAllCategories) // <--- APPLY checkUser MIDDLEWARE HERE
    .post(protect, authorize('admin'), createCategory);

router.route('/:id')
    .get(protect, getCategoryById) // <--- Optional: Apply checkUser here too if getCategoryById logic changes based on user
    .put(protect, authorize('admin'), updateCategory); // updateCategory now handles status toggling
    // .delete(protect, authorize('admin'), deleteCategory); // Remove if soft delete is done via PUT to updateCategory

module.exports = router;