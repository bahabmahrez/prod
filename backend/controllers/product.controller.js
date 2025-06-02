// controllers/product.controller.js
const Product = require('../models/Product.model');
const Manufacturer = require('../models/Manufacturer.model');
const Category = require('../models/Category.model');
// const { generateQRCodeDataURL } = require('../utils/qrCodeGenerator'); // If generating QR on backend for storage/display

// @desc    Create a new product
// @route   POST /api/products
// @access  Private/Manufacturer
const createProduct = async (req, res, next) => {
    const {
        name,
        description,
        categoryId,
        sku,
        images,
        origin,
        composition,
        // OLD 'certifications' field is removed from here
        price,
        dppInformation // Expecting the dppInformation object from the request body
    } = req.body;

    const userId = req.user._id; // Assuming 'protect' middleware populates req.user

    try {
        // 1. Find the manufacturer profile
        const manufacturerProfile = await Manufacturer.findOne({ userAccount: userId });
        if (!manufacturerProfile) {
            res.status(403);
            return next(new Error('User is not registered as a manufacturer or profile not found.'));
        }
        if (manufacturerProfile.verificationStatus !== 'approved') {
            res.status(403);
            return next(new Error('Manufacturer account is not yet approved. Cannot add products.'));
        }

        // 2. Validate Category
        if (!categoryId) {
            res.status(400);
            return next(new Error('Category ID is required.'));
        }
        const category = await Category.findById(categoryId);
        if (!category || !category.isActive) {
            res.status(400);
            return next(new Error('Invalid or inactive category selected.'));
        }

        // 3. Basic Product Validation
        if (!name || !description) {
            res.status(400);
            return next(new Error('Product name and description are required.'));
        }

        const product = new Product({
            name,
            description,
            manufacturer: manufacturerProfile._id,
            category: categoryId,
            sku,
            images,
            origin,
            composition,
            price,
            dppInformation // Pass the whole dppInformation object
        });

        const createdProduct = await product.save();

        // Set qrCodeData to product's _id if not set by a pre-save hook
        if (!createdProduct.qrCodeData) {
            createdProduct.qrCodeData = createdProduct._id.toString();
            await createdProduct.save(); // Save again to store qrCodeData
        }

        res.status(201).json(createdProduct);
    } catch (error) {
        next(error);
    }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Manufacturer (owner) or Admin
const updateProduct = async (req, res, next) => {
    const {
        name,
        description,
        categoryId,
        sku,
        images,
        origin,
        composition,
        // OLD 'certifications' field is removed from here
        isActive,
        price,
        dppInformation // Expecting the dppInformation object from the request body
    } = req.body;

    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            res.status(404);
            return next(new Error('Product not found'));
        }

        // Authorization check (isOwner or isAdmin)
        const manufacturerProfile = await Manufacturer.findById(product.manufacturer);
        const isOwner = manufacturerProfile && manufacturerProfile.userAccount.equals(req.user._id);
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isAdmin) {
            res.status(403);
            return next(new Error('User not authorized to update this product'));
        }

        // Validate Category if changed
        if (categoryId && categoryId.toString() !== product.category.toString()) {
            const category = await Category.findById(categoryId);
            if (!category || !category.isActive) {
                res.status(400);
                return next(new Error('Invalid or inactive category selected for update.'));
            }
            product.category = categoryId;
        }

        // Update standard fields
        if (name) product.name = name;
        if (description) product.description = description;
        if (sku !== undefined) product.sku = sku;
        if (images) product.images = images; // Assuming complete array replacement
        if (origin !== undefined) product.origin = origin;
        if (composition) product.composition = composition; // Assuming complete array replacement

        if (typeof isActive === 'boolean') {
            product.isActive = isActive;
        }

        if (price) {
            product.price = {
                amount: price.amount !== undefined ? price.amount : product.price?.amount,
                currency: price.currency || product.price?.currency || 'USD'
            };
        } else if (price === null && product.price) {
            product.price = undefined; // Or null, to remove price
        }

        // Handle dppInformation update (merge strategy)
        if (dppInformation) {
            if (product.dppInformation) {
                // Merge new dppInformation into existing
                for (const key in dppInformation) {
                    if (dppInformation.hasOwnProperty(key)) {
                        // For nested objects like carbonFootprint or waterUsage, merge their properties
                        if (typeof dppInformation[key] === 'object' && dppInformation[key] !== null && !Array.isArray(dppInformation[key]) && product.dppInformation[key]) {
                            product.dppInformation[key] = { ...product.dppInformation[key], ...dppInformation[key] };
                        } else {
                            // For direct properties or arrays (like environmentalCertifications), assign directly
                            product.dppInformation[key] = dppInformation[key];
                        }
                    }
                }
            } else {
                // If product.dppInformation doesn't exist, assign the new object directly
                product.dppInformation = dppInformation;
            }
        } else if (dppInformation === null && product.dppInformation) {
            // If dppInformation is explicitly sent as null in request body, remove it from product
            product.dppInformation = undefined;
        }

        const updatedProduct = await product.save();
        res.status(200).json(updatedProduct);
    } catch (error) {
        next(error);
    }
};
// @desc    Get all products (with filtering, pagination options)
// @route   GET /api/products
// @access  Public (conditionally shows all for admin/manufacturer owner)
const getAllProducts = async (req, res, next) => {
    const {
        page: pageQuery = 1,
        pageSize: pageSizeQuery = 10,
        keyword: keywordQuery,
        category: categoryQuery,
        manufacturer: manufacturerQuery,
        sortBy: sortByQuery, // e.g., name_asc, createdAt_desc
        isActive: isActiveQuery // true, false, or undefined/all
    } = req.query;

    const pageSize = parseInt(pageSizeQuery) || 10;
    const page = parseInt(pageQuery) || 1;

    // --- Build Filters ---
    const filters = {};

    if (keywordQuery) {
        filters.name = { $regex: keywordQuery, $options: 'i' };
    }
    if (categoryQuery) {
        filters.category = categoryQuery;
    }
    if (manufacturerQuery) {
        filters.manufacturer = manufacturerQuery;
    }

    // --- Special isActive handling based on user role and query ---
    const isAuthenticated = !!req.user; // True if user is logged in (protect middleware populates req.user)
    const isAdmin = isAuthenticated && req.user.role === 'admin';
    const isManufacturerOwnerViewingOwn = isAuthenticated &&
        req.user.role === 'manufacturer' &&
        manufacturerQuery && // They are explicitly asking for a manufacturer's products
        req.user.manufacturerDetails?._id.toString() === manufacturerQuery; // And it's THEIR manufacturer ID

    if (isAdmin || isManufacturerOwnerViewingOwn) {
        // Admin or Manufacturer viewing their own products:
        // They can see all by default, or filter by specific isActive status
        if (isActiveQuery !== undefined && isActiveQuery !== 'all') { // Allow 'true', 'false'
            filters.isActive = isActiveQuery === 'true';
        }
        // If isActiveQuery is 'all' or undefined, no isActive filter is applied for them, showing all.
    } else {
        // Public view or Manufacturer viewing other's products (if allowed by some other logic, usually not):
        // Always filter for active products only.
        filters.isActive = true;
    }

    // --- Sorting ---
    let sortOptions = { createdAt: -1 }; // Default sort
    if (sortByQuery) {
        const parts = (sortByQuery).split('_'); // E.g., "name_asc"
        if (parts.length === 2) {
            const field = parts[0];
            const order = parts[1] === 'desc' ? -1 : 1;
            sortOptions = { [field]: order };
        } else {
            sortOptions = { [sortByQuery]: 1 }; // Default to ascending if no order specified
        }
    }
    // Special handling for price sorting if price is an object { amount, currency }
    if (sortOptions['price']) {
        sortOptions['price.amount'] = sortOptions['price'];
        delete sortOptions['price'];
    }


    try {
        const count = await Product.countDocuments(filters);
        const products = await Product.find(filters)
            .populate('category', 'name')
            .populate({
                path: 'manufacturer',
                select: 'companyName verificationStatus userAccount', // Select fields you need
                // Optionally populate user details from manufacturer if needed for display
                // populate: { path: 'userAccount', select: 'username email' }
            })
            .sort(sortOptions)
            .limit(pageSize)
            .skip(pageSize * (page - 1));

        res.status(200).json({
            products,
            page,
            pages: Math.ceil(count / pageSize),
            count,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get a single product by ID
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.id)
            .populate('category', 'name description')
            .populate('manufacturer', 'companyName companyEmail website verificationStatus'); // Populate more manufacturer details

        if (product && product.isActive) {
            // Here you could also fetch and append reviews if desired
            // const reviews = await Review.find({ product: product._id });
            res.status(200).json(product /*, reviews */);
        } else if (product && !product.isActive && req.user && (req.user.role === 'admin' || (req.user.role === 'manufacturer' && product.manufacturer.userAccount.equals(req.user._id)))) {
            // Admin or product owner can see inactive products
            res.status(200).json(product);
        }
        else {
            res.status(404);
            return next(new Error('Product not found or is inactive'));
        }
    } catch (error) {
        next(error);
    }
};


// @desc    Delete a product (soft delete)
// @route   DELETE /api/products/:id
// @access  Private/Manufacturer (owner) or Admin
const deleteProduct = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            res.status(404);
            return next(new Error('Product not found'));
        }

        const manufacturerProfile = await Manufacturer.findById(product.manufacturer);
        const isOwner = manufacturerProfile && manufacturerProfile.userAccount.equals(req.user._id);
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isAdmin) {
            res.status(403);
            return next(new Error('User not authorized to delete this product'));
        }

        // Soft delete
        product.isActive = false;
        await product.save();
        res.status(200).json({ message: 'Product deactivated successfully' });

        // Hard delete (if preferred)
        // await product.deleteOne();
        // res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error) {
        next(error);
    }
};

// @desc    Get product by QR Code Data (assuming qrCodeData is unique, like product._id)
// @route   GET /api/products/qr/:qrData
// @access  Public
const getProductByQRCode = async (req, res, next) => {
    try {
        // Assuming qrCodeData stores the product's _id.
        // If it stores something else, adjust the query accordingly.
        const product = await Product.findOne({ qrCodeData: req.params.qrData, isActive: true })
            .populate('category', 'name')
            .populate('manufacturer', 'companyName verificationStatus');

        if (!product) {
            res.status(404);
            return next(new Error('Product not found for this QR code or is inactive.'));
        }
        res.status(200).json(product);
    } catch (error) {
        next(error);
    }
};


module.exports = {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    getProductByQRCode,
};