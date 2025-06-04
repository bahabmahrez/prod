const Product = require('../models/Product.model');
const Manufacturer = require('../models/Manufacturer.model');
const Category = require('../models/Category.model');

const createProduct = async (req, res, next) => {
    const {
        name,
        description,
        categoryId,
        sku,
        images,
        origin,
        composition,
        price,
        dppInformation  
    } = req.body;

    const userId = req.user._id;  

    try {
         const manufacturerProfile = await Manufacturer.findOne({ userAccount: userId });
        if (!manufacturerProfile) {
            res.status(403);
            return next(new Error('User is not registered as a manufacturer or profile not found.'));
        }
        if (manufacturerProfile.verificationStatus !== 'approved') {
            res.status(403);
            return next(new Error('Manufacturer account is not yet approved. Cannot add products.'));
        }

         if (!categoryId) {
            res.status(400);
            return next(new Error('Category ID is required.'));
        }
        const category = await Category.findById(categoryId);
        if (!category || !category.isActive) {
            res.status(400);
            return next(new Error('Invalid or inactive category selected.'));
        }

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
            dppInformation  
        });

        const createdProduct = await product.save();

         if (!createdProduct.qrCodeData) {
            createdProduct.qrCodeData = createdProduct._id.toString();
            await createdProduct.save();  
        }

        res.status(201).json(createdProduct);
    } catch (error) {
        next(error);
    }
};
 
const updateProduct = async (req, res, next) => {
    const {
        name,
        description,
        categoryId,
        sku,
        images,
        origin,
        composition,
         isActive,
        price,
        dppInformation  
    } = req.body;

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
            return next(new Error('User not authorized to update this product'));
        }

         if (categoryId && categoryId.toString() !== product.category.toString()) {
            const category = await Category.findById(categoryId);
            if (!category || !category.isActive) {
                res.status(400);
                return next(new Error('Invalid or inactive category selected for update.'));
            }
            product.category = categoryId;
        }
 
         if (name) product.name = name;
        if (description) product.description = description;
        if (sku !== undefined) product.sku = sku;
        if (images) product.images = images; 
        if (origin !== undefined) product.origin = origin;
        if (composition) product.composition = composition;  

        if (typeof isActive === 'boolean') {
            product.isActive = isActive;
        }

        if (price) {
            product.price = {
                amount: price.amount !== undefined ? price.amount : product.price?.amount,
                currency: price.currency || product.price?.currency || 'USD'
            };
        } else if (price === null && product.price) {
            product.price = undefined;  
        }

         if (dppInformation) {
            if (product.dppInformation) {
                 for (const key in dppInformation) {
                    if (dppInformation.hasOwnProperty(key)) {
                         if (typeof dppInformation[key] === 'object' && dppInformation[key] !== null && !Array.isArray(dppInformation[key]) && product.dppInformation[key]) {
                            product.dppInformation[key] = { ...product.dppInformation[key], ...dppInformation[key] };
                        } else {
                             product.dppInformation[key] = dppInformation[key];
                        }
                    }
                }
            } else {
                 product.dppInformation = dppInformation;
            }
        } else if (dppInformation === null && product.dppInformation) {
             product.dppInformation = undefined;
        }

        const updatedProduct = await product.save();
        res.status(200).json(updatedProduct);
    } catch (error) {
        next(error);
    }
};
 
const getAllProducts = async (req, res, next) => {
    const {
        page: pageQuery = 1,
        pageSize: pageSizeQuery = 10,
        keyword: keywordQuery,
        category: categoryQuery,
        manufacturer: manufacturerQuery,
        sortBy: sortByQuery,  
        isActive: isActiveQuery  
    } = req.query;

    const pageSize = parseInt(pageSizeQuery) || 10;
    const page = parseInt(pageQuery) || 1;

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

     const isAuthenticated = !!req.user;  
    const isAdmin = isAuthenticated && req.user.role === 'admin';
    const isManufacturerOwnerViewingOwn = isAuthenticated &&
        req.user.role === 'manufacturer' &&
        manufacturerQuery &&  
        req.user.manufacturerDetails?._id.toString() === manufacturerQuery; 

    if (isAdmin || isManufacturerOwnerViewingOwn) {
 
        if (isActiveQuery !== undefined && isActiveQuery !== 'all') { 
            filters.isActive = isActiveQuery === 'true';
        }
     } else {
 
        filters.isActive = true;
    }

     let sortOptions = { createdAt: -1 };  
    if (sortByQuery) {
        const parts = (sortByQuery).split('_');  
        if (parts.length === 2) {
            const field = parts[0];
            const order = parts[1] === 'desc' ? -1 : 1;
            sortOptions = { [field]: order };
        } else {
            sortOptions = { [sortByQuery]: 1 };  
        }
    }
   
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
                select: 'companyName verificationStatus userAccount', 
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

 
const getProductById = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.id)
            .populate('category', 'name description')
            .populate('manufacturer', 'companyName companyEmail website verificationStatus'); 

        if (product && product.isActive) {
 
            res.status(200).json(product);
        } else if (product && !product.isActive && req.user && (req.user.role === 'admin' || (req.user.role === 'manufacturer' && product.manufacturer.userAccount.equals(req.user._id)))) {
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

         product.isActive = false;
        await product.save();
        res.status(200).json({ message: 'Product deactivated successfully' });

  
    } catch (error) {
        next(error);
    }
};

 
const getProductByQRCode = async (req, res, next) => {
    try {
 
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