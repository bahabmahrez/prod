// controllers/category.controller.js
const Category = require('../models/Category.model');

// @desc    Create a new category
// @route   POST /api/categories
// @access  Private/Admin
const createCategory = async (req, res, next) => {
    const { name, description } = req.body;

    if (!name) {
        res.status(400);
        return next(new Error('Category name is required'));
    }

    try {
        const categoryExists = await Category.findOne({ name });
        if (categoryExists) {
            res.status(400);
            return next(new Error('Category with this name already exists'));
        }

        const category = await Category.create({
            name,
            description,
        });

        res.status(201).json(category);
    } catch (error) {
        next(error);
    }
};

// @desc    Get all categories
// @route   GET /api/categories
// @access  Public (or Private for authenticated users if preferred)
const getAllCategories = async (req, res, next) => {
    try {
        const query = {};
         if (req.user && req.user.role === 'admin' && req.query.forAdminList === 'true') {
            // Admin is requesting the full list for management (don't filter by isActive)
        } else {
            // Default for public consumption (e.g., product form dropdowns)
            query.isActive = true;
        }

        const categories = await Category.find(query).sort({ name: 1 });
        res.status(200).json(categories);
    } catch (error) {
        next(error);
    }
};

// @desc    Get a single category by ID
// @route   GET /api/categories/:id
// @access  Public (or Private)
const getCategoryById = async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id);

        if (category && category.isActive) { // Only show if active, or all for admin
            res.status(200).json(category);
        } else if (category && !category.isActive && req.user && req.user.role === 'admin') {
            // Admin can see inactive categories
             res.status(200).json(category);
        }
        else {
            res.status(404);
            return next(new Error('Category not found or is inactive'));
        }
    } catch (error) {
        // CastError will be handled by global error handler if ID is invalid format
        next(error);
    }
};

// @desc    Update a category
// @route   PUT /api/categories/:id
// @access  Private/Admin
const updateCategory = async (req, res, next) => {
    const { name, description, isActive } = req.body;

    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            res.status(404);
            return next(new Error('Category not found'));
        }

        // Check if new name already exists for another category
        if (name && name !== category.name) {
            const categoryExists = await Category.findOne({ name });
            if (categoryExists) {
                res.status(400);
                return next(new Error('Another category with this name already exists'));
            }
        }

        category.name = name || category.name;
        category.description = description !== undefined ? description : category.description;
        if (typeof isActive === 'boolean') { // Explicitly check for boolean to allow setting to false
            category.isActive = isActive;
        }


        const updatedCategory = await category.save();
        res.status(200).json(updatedCategory);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a category (soft delete by setting isActive to false, or hard delete)
// @route   DELETE /api/categories/:id
// @access  Private/Admin
const deleteCategory = async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            res.status(404);
            return next(new Error('Category not found'));
        }

        // Option 1: Soft delete (recommended)
        category.isActive = false;
        await category.save();
        res.status(200).json({ message: 'Category deactivated successfully' });

        // Option 2: Hard delete (uncomment if you prefer permanent deletion)
        // await category.deleteOne(); // Mongoose v5+
        // await Category.findByIdAndDelete(req.params.id); // Alternative
        // res.status(200).json({ message: 'Category deleted successfully' });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createCategory,
    getAllCategories,
    getCategoryById,
    updateCategory,
    deleteCategory,
};