const Category = require('../models/Category.model');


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

const getAllCategories = async (req, res, next) => {
    try {
        const query = {};
         if (req.user && req.user.role === 'admin' && req.query.forAdminList === 'true') {
        } else {
            query.isActive = true;
        }

        const categories = await Category.find(query).sort({ name: 1 });
        res.status(200).json(categories);
    } catch (error) {
        next(error);
    }
};

const getCategoryById = async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id);

        if (category && category.isActive) { 
            res.status(200).json(category);
        } else if (category && !category.isActive && req.user && req.user.role === 'admin') {
             res.status(200).json(category);
        }
        else {
            res.status(404);
            return next(new Error('Category not found or is inactive'));
        }
    } catch (error) {
        next(error);
    }
};


const updateCategory = async (req, res, next) => {
    const { name, description, isActive } = req.body;

    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            res.status(404);
            return next(new Error('Category not found'));
        }

        if (name && name !== category.name) {
            const categoryExists = await Category.findOne({ name });
            if (categoryExists) {
                res.status(400);
                return next(new Error('Another category with this name already exists'));
            }
        }

        category.name = name || category.name;
        category.description = description !== undefined ? description : category.description;
        if (typeof isActive === 'boolean') { 
            category.isActive = isActive;
        }


        const updatedCategory = await category.save();
        res.status(200).json(updatedCategory);
    } catch (error) {
        next(error);
    }
};


const deleteCategory = async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            res.status(404);
            return next(new Error('Category not found'));
        }


        category.isActive = false;
        await category.save();
        res.status(200).json({ message: 'Category deactivated successfully' });

 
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