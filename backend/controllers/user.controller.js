// controllers/user.controller.js
const User = require('../models/User.model');
const Review = require('../models/Review.model');
const mongoose = require('mongoose'); // For ObjectId validation if needed

// @desc    Get current user's profile (already in auth.controller.js as getMe, so no need to duplicate if it serves the purpose)
//          However, if /api/users/me is preferred over /api/auth/me for GET, you could move it here.
//          For now, we'll assume /api/auth/me is sufficient for GETTING the profile.

// @desc    Update current user's profile (firstName, lastName, email)
// @route   PUT /api/users/me
// @access  Private
const updateMyProfile = async (req, res, next) => {
    const { firstName, lastName, email } = req.body;
    const userId = req.user._id;

    try {
        const user = await User.findById(userId);

        if (!user) {
            res.status(404);
            return next(new Error('User not found'));
        }

        // Update fields if provided
        user.firstName = firstName || user.firstName;
        user.lastName = lastName || user.lastName;

        // Handle email update carefully due to uniqueness
        if (email && email !== user.email) {
            const emailExists = await User.findOne({ email: email.toLowerCase(), _id: { $ne: userId } });
            if (emailExists) {
                res.status(400);
                return next(new Error('Email already in use by another account.'));
            }
            user.email = email.toLowerCase();
        }

        // Note: Password updates should ideally be a separate, more secure endpoint/flow.
        // For this, we are only handling firstName, lastName, and email.

        const updatedUser = await user.save();

        // Return updated user data (excluding password)
        res.status(200).json({
            _id: updatedUser._id,
            firstName: updatedUser.firstName,
            lastName: updatedUser.lastName,
            username: updatedUser.username,
            email: updatedUser.email,
            role: updatedUser.role,
            // You might want to fetch and return manufacturerDetails if they are a manufacturer
        });

    } catch (error) {
        next(error);
    }
};

// @desc    Get all reviews submitted by the current user
// @route   GET /api/users/me/reviews
// @access  Private
const getMyReviews = async (req, res, next) => {
    const userId = req.user._id;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const page = parseInt(req.query.page) || 1;

    try {
        const query = { user: userId };

        const count = await Review.countDocuments(query);
        const reviews = await Review.find(query)
            .populate('product', 'name images') // Populate product name and maybe a primary image
            .sort({ createdAt: -1 })
            .limit(pageSize)
            .skip(pageSize * (page - 1))
            .lean(); // Use .lean() for faster queries if you don't need Mongoose docs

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