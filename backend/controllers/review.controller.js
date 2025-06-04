 const Review = require('../models/Review.model');
const Product = require('../models/Product.model');


const createReview = async (req, res, next) => {
    const { rating, comment } = req.body;
    const productId = req.params.productId;
    const userId = req.user._id;  

    if (!rating) {
        res.status(400);
        return next(new Error('Rating is required.'));
    }
    if (req.user.role !== 'consumer') {
        res.status(403);
        return next(new Error('Only consumers can submit reviews.'));
    }

    try {
        const product = await Product.findById(productId);
        if (!product || !product.isActive) {
            res.status(404);
            return next(new Error('Product not found or is inactive. Cannot review.'));
        }

         const existingReview = await Review.findOne({ product: productId, user: userId });
        if (existingReview) {
            res.status(400);
            return next(new Error('You have already reviewed this product.'));
        }

        const review = await Review.create({
            product: productId,
            user: userId,
            rating: Number(rating),
            comment,
        });

         
        res.status(201).json(review);
    } catch (error) {
        next(error);
    }
};
 
const getProductReviews = async (req, res, next) => {
    const productId = req.params.productId;
    const pageSize = parseInt(req.query.pageSize) || 5;
    const page = parseInt(req.query.page) || 1;

    try {
        const product = await Product.findById(productId);
        if (!product) { 
            res.status(404);
            return next(new Error('Product not found.'));
        }

        const count = await Review.countDocuments({ product: productId });
        const reviews = await Review.find({ product: productId })
            .populate('user', 'username firstName lastName')  
            .sort({ createdAt: -1 })  
            .limit(pageSize)
            .skip(pageSize * (page - 1));

        res.status(200).json({
            reviews,
            page,
            pages: Math.ceil(count / pageSize),
            count,
        });
    } catch (error) {
        next(error);
    }
};

 
const getReviewById = async (req, res, next) => {
    try {
        const review = await Review.findById(req.params.id).populate('user', 'username').populate('product', 'name');
        if (!review) {
            res.status(404);
            return next(new Error('Review not found'));
        }
        res.status(200).json(review);
    } catch (error) {
        next(error);
    }
};


 
const updateReview = async (req, res, next) => {
    const { rating, comment } = req.body;
    const reviewId = req.params.id;
    const userId = req.user._id;

    try {
        const review = await Review.findById(reviewId);
        if (!review) {
            res.status(404);
            return next(new Error('Review not found'));
        }

         const isOwner = review.user.equals(userId);
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isAdmin) {
            res.status(403);
            return next(new Error('Not authorized to update this review.'));
        }

        if (rating) review.rating = Number(rating);
        if (comment !== undefined) review.comment = comment;  

        const updatedReview = await review.save();
 

        res.status(200).json(updatedReview);
    } catch (error) {
        next(error);
    }
};

 
const deleteReview = async (req, res, next) => {
    const reviewId = req.params.id;
    const userId = req.user._id;

    try {
        const review = await Review.findById(reviewId);
        if (!review) {
            res.status(404);
            return next(new Error('Review not found'));
        }

        const isOwner = review.user.equals(userId);
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isAdmin) {
            res.status(403);
            return next(new Error('Not authorized to delete this review.'));
        }

        const productId = review.product;  
        await review.deleteOne(); 

 
        res.status(200).json({ message: 'Review removed successfully' });
    } catch (error) {
        next(error);
    }
};


 const updateProductRating = async (productId) => {
    try {
        const stats = await Review.aggregate([
            { $match: { product: new mongoose.Types.ObjectId(productId) } },
            {
                $group: {
                    _id: '$product',
                    numReviews: { $sum: 1 },
                    avgRating: { $avg: '$rating' }
                }
            }
        ]);

        if (stats.length > 0) {
            await Product.findByIdAndUpdate(productId, {
                averageRating: stats[0].avgRating.toFixed(1),  
                numberOfReviews: stats[0].numReviews
            });
        } else {
             await Product.findByIdAndUpdate(productId, {
                averageRating: 0,
                numberOfReviews: 0
            });
        }
    } catch (error) {
        console.error('Error updating product rating:', error);
     }
};


module.exports = {
    createReview,
    getProductReviews,
    getReviewById,
    updateReview,
    updateProductRating,
    deleteReview,
};