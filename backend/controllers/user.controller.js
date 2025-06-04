 const User = require('../models/User.model');
const Review = require('../models/Review.model');
const mongoose = require('mongoose'); 


const updateMyProfile = async (req, res, next) => {
    const { firstName, lastName, email } = req.body;
    const userId = req.user._id;

    try {
        const user = await User.findById(userId);

        if (!user) {
            res.status(404);
            return next(new Error('User not found'));
        }

         user.firstName = firstName || user.firstName;
        user.lastName = lastName || user.lastName;

         if (email && email !== user.email) {
            const emailExists = await User.findOne({ email: email.toLowerCase(), _id: { $ne: userId } });
            if (emailExists) {
                res.status(400);
                return next(new Error('Email already in use by another account.'));
            }
            user.email = email.toLowerCase();
        }

 
        const updatedUser = await user.save();

         res.status(200).json({
            _id: updatedUser._id,
            firstName: updatedUser.firstName,
            lastName: updatedUser.lastName,
            username: updatedUser.username,
            email: updatedUser.email,
            role: updatedUser.role,
         });

    } catch (error) {
        next(error);
    }
};

 
const getMyReviews = async (req, res, next) => {
    const userId = req.user._id;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const page = parseInt(req.query.page) || 1;

    try {
        const query = { user: userId };

        const count = await Review.countDocuments(query);
        const reviews = await Review.find(query)
            .populate('product', 'name images')  
            .sort({ createdAt: -1 })
            .limit(pageSize)
            .skip(pageSize * (page - 1))
            .lean();  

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

module.exports = {
    updateMyProfile,
    getMyReviews,
};