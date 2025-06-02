// controllers/admin.controller.js
const Manufacturer = require('../models/Manufacturer.model');
const User = require('../models/User.model');
const Product = require('../models/Product.model');
const Category = require('../models/Category.model'); 
const Notification = require('../models/Notification.model'); 
const { sendEmail } = require('../utils/emailService');
// (Other models if needed for other admin functions)

// --- Manufacturer Management by Admin ---

// @desc    Get all manufacturers (for admin)
// @route   GET /api/admin/manufacturers
// @access  Private/Admin
// Backend: controllers/admin.controller.js
const getAllManufacturersAdmin = async (req, res, next) => {
    try {
        const { status, keyword, page = 1, limit = 10, sortBy = 'createdAt', order = 'desc' } = req.query;
        const query = {};

        if (status) {
            query.verificationStatus = status;
        }
        if (keyword) {
            // Assuming you have a text index or want to search specific fields
            // For simplicity, let's search companyName. Adjust as needed.
            query.companyName = { $regex: keyword, $options: 'i' };
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const sortOrder = order === 'asc' ? 1 : -1;
        const sortOptions = { [sortBy]: sortOrder };

        // Fetching the data for the current page
        const manufacturers = await Manufacturer.find(query)
            .populate('userAccount', 'firstName lastName username email _id isActive') // Populate with needed fields
            .sort(sortOptions)
            .skip(skip)
            .limit(parseInt(limit))
            .lean(); // .lean() can be good for performance if you don't need Mongoose documents

        // Getting the total count of documents matching the query (for pagination)
        const count = await Manufacturer.countDocuments(query);

        // Send the response as an object
        res.status(200).json({ // <--- ENSURE THIS STRUCTURE
            manufacturers: manufacturers,
            count: count,
            // Optionally add page and pages info if frontend needs it directly
            // currentPage: parseInt(page),
            // totalPages: Math.ceil(count / parseInt(limit))
        });

    } catch (error) {
        console.error('Error in getAllManufacturersAdmin:', error);
        next(error);
    }
};

// @desc    Get a single manufacturer's details by ID (for admin)
// @route   GET /api/admin/manufacturers/:id
// @access  Private/Admin
const getManufacturerByIdAdmin = async (req, res, next) => {
    try {
        const manufacturer = await Manufacturer.findById(req.params.id)
            .populate('userAccount', 'firstName lastName username email role isActive documents'); // Include documents for admin review

        if (!manufacturer) {
            res.status(404);
            return next(new Error('Manufacturer not found'));
        }
        res.status(200).json(manufacturer);
    } catch (error) {
        next(error);
    }
};

// @desc    Update a manufacturer's verification status and details (by admin)
// @route   PUT /api/admin/manufacturers/:id
// @access  Private/Admin
const updateManufacturerAdmin = async (req, res, next) => {
    const { verificationStatus, adminRemarks, companyName, companyEmail, isActiveUser } = req.body;
    const manufacturerId = req.params.id;

    try {
        const manufacturer = await Manufacturer.findById(manufacturerId).populate('userAccount');
        if (!manufacturer) {
            res.status(404);
            return next(new Error('Manufacturer not found'));
        }

        const oldStatus = manufacturer.verificationStatus; // Store old status for comparison

        if (verificationStatus) manufacturer.verificationStatus = verificationStatus;
        if (adminRemarks !== undefined) manufacturer.adminRemarks = adminRemarks;
        if (companyName) manufacturer.companyName = companyName;
        if (companyEmail) manufacturer.companyEmail = companyEmail;

        if (typeof isActiveUser === 'boolean' && manufacturer.userAccount) {
            manufacturer.userAccount.isActive = isActiveUser;
            await manufacturer.userAccount.save();
        }

        const updatedManufacturer = await manufacturer.save();

        // --- SEND NOTIFICATION EMAIL TO MANUFACTURER ---
        if (verificationStatus && verificationStatus !== oldStatus && manufacturer.userAccount) {
            let emailSubject = '';
            let emailText = '';

            if (verificationStatus === 'approved') {
                emailSubject = 'Your ProductWise Manufacturer Account is Approved!';
                emailText = `Dear ${manufacturer.companyName || manufacturer.userAccount.firstName},\n\nCongratulations! Your manufacturer account on ProductWise has been approved. You can now log in and start adding your products.\n\nRemarks: ${adminRemarks || 'None'}\n\nThanks,\nThe ProductWise Admin Team`;
            } else if (verificationStatus === 'rejected') {
                emailSubject = 'Update on Your ProductWise Manufacturer Account';
                emailText = `Dear ${manufacturer.companyName || manufacturer.userAccount.firstName},\n\nWe regret to inform you that your manufacturer account application on ProductWise has been rejected.\n\nReason: ${adminRemarks || 'Please contact support for more information.'}\n\nThanks,\nThe ProductWise Admin Team`;
            } else if (verificationStatus === 'resubmit_required') {
                emailSubject = 'Action Required: Your ProductWise Manufacturer Account';
                emailText = `Dear ${manufacturer.companyName || manufacturer.userAccount.firstName},\n\nThere's an update regarding your manufacturer account application on ProductWise. We require some additional information or clarification.\n\nDetails: ${adminRemarks || 'Please review your application and re-submit necessary documents or information.'}\n\nPlease log in to your account to see the details and take action.\n\nThanks,\nThe ProductWise Admin Team`;
            }

            if (emailSubject && manufacturer.userAccount.email) {
                try {
                    await sendEmail({
                        to: manufacturer.userAccount.email, // Email of the user linked to the manufacturer
                        subject: emailSubject,
                        text: emailText,
                    });
                } catch (emailError) {
                    console.error(`Failed to send status update email to ${manufacturer.userAccount.email}:`, emailError);
                }
            }
        }
        // --- END SEND NOTIFICATION EMAIL ---

        res.status(200).json(updatedManufacturer);
    } catch (error) {
        next(error);
    }
};

// --- User Management by Admin ---

// @desc    Get all users (for admin)
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsersAdmin = async (req, res, next) => {
    try {
        const { role, isActive, keyword } = req.query;
        const query = {};

        if (role) query.role = role;
        if (isActive !== undefined) query.isActive = isActive === 'true'; // Convert string to boolean

        if (keyword) {
            query.$or = [ // Search by name, username, or email
                { firstName: { $regex: keyword, $options: 'i' } },
                { lastName: { $regex: keyword, $options: 'i' } },
                { username: { $regex: keyword, $options: 'i' } },
                { email: { $regex: keyword, $options: 'i' } },
            ];
        }

        // Exclude password from the result
        const users = await User.find(query).select('-password').sort({ createdAt: -1 });
        res.status(200).json(users);
    } catch (error) {
        next(error);
    }
};

// @desc    Get a single user's details by ID (for admin)
// @route   GET /api/admin/users/:id
// @access  Private/Admin
const getUserByIdAdmin = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).select('-password');
        if (!user) {
            res.status(404);
            return next(new Error('User not found'));
        }
        // If user is a manufacturer, also fetch their manufacturer profile
        let manufacturerProfile = null;
        if (user.role === 'manufacturer') {
            manufacturerProfile = await Manufacturer.findOne({ userAccount: user._id });
        }
        res.status(200).json({ user, manufacturerProfile });
    } catch (error) {
        next(error);
    }
};

// @desc    Update a user's details (role, isActive) (by admin)
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
const updateUserAdmin = async (req, res, next) => {
    const { role, isActive, firstName, lastName, username, email } = req.body; // Admin can update these
    const userId = req.params.id;

    try {
        const user = await User.findById(userId).select('-password'); // Exclude password
        if (!user) {
            res.status(404);
            return next(new Error('User not found'));
        }

        // Prevent admin from changing their own role or deactivating themselves (safety)
        if (user._id.equals(req.user._id) && (role && role !== 'admin' || isActive === false)) {
            res.status(400);
            return next(new Error('Admin cannot change their own role from admin or deactivate their own account.'));
        }

        if (role) user.role = role;
        if (typeof isActive === 'boolean') user.isActive = isActive;
        if (firstName) user.firstName = firstName;
        if (lastName) user.lastName = lastName;
        if (username) user.username = username; // Ensure username uniqueness is handled by DB index
        if (email) user.email = email; // Ensure email uniqueness is handled by DB index

        // Admin should not update password here. Use a separate password reset flow.

        const updatedUser = await user.save();
        res.status(200).json(updatedUser);
    } catch (error) {
        // Handle potential duplicate username/email errors (code 11000)
        next(error);
    }
};

// @desc    Delete a user (soft delete by admin)
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUserAdmin = async (req, res, next) => {
    const userId = req.params.id;
    try {
        const user = await User.findById(userId);
        if (!user) {
            res.status(404);
            return next(new Error('User not found'));
        }

        // Prevent admin from deactivating themselves
        if (user._id.equals(req.user._id)) {
            res.status(400);
            return next(new Error('Admin cannot deactivate their own account.'));
        }

        // Soft delete:
        user.isActive = false;
        await user.save();
        // If user was a manufacturer, consider deactivating their products or profile too (business rule)
        // if (user.role === 'manufacturer') {
        //     await Manufacturer.updateOne({ userAccount: user._id }, { $set: { verificationStatus: 'suspended_account' } }); // Example
        //     await Product.updateMany({ manufacturer: user._id }, { $set: { isActive: false } });
        // }

        res.status(200).json({ message: 'User deactivated successfully' });

        // Hard delete (if preferred, be careful!)
        // await User.findByIdAndDelete(userId);
        // if (user.role === 'manufacturer') {
        //     await Manufacturer.deleteOne({ userAccount: user._id });
        //     // Consider what to do with products from this manufacturer
        // }
        // res.status(200).json({ message: 'User permanently deleted' });

    } catch (error)
 {
        next(error);
    }
};
// @desc    Get all notifications for admin (e.g., unread first, then by date)
// @route   GET /api/admin/notifications
// @access  Private/Admin
const getAdminNotifications = async (req, res, next) => {
    try {
        const { isRead, type } = req.query;
        const query = {};

        if (isRead !== undefined) query.isRead = isRead === 'true';
        if (type) query.type = type;

        const notifications = await Notification.find(query)
            .sort({ isRead: 1, createdAt: -1 }) // Unread first, then newest
            .limit(parseInt(req.query.limit) || 20); // Limit results

        const unreadCount = await Notification.countDocuments({ isRead: false });

        res.status(200).json({ notifications, unreadCount });
    } catch (error) {
        next(error);
    }
};
// @desc    Mark a notification as read (or unread)
// @route   PUT /api/admin/notifications/:id
// @access  Private/Admin
const updateNotificationStatus = async (req, res, next) => {
    const { isRead } = req.body;
    const notificationId = req.params.id;

    if (typeof isRead !== 'boolean') {
        res.status(400);
        return next(new Error('isRead field (boolean) is required in the request body.'));
    }

    try {
        const notification = await Notification.findById(notificationId);
        if (!notification) {
            res.status(404);
            return next(new Error('Notification not found.'));
        }

        notification.isRead = isRead;
        await notification.save();

        res.status(200).json(notification);
    } catch (error) {
        next(error);
    }
};

// @desc    Mark all notifications as read
// @route   PUT /api/admin/notifications/mark-all-read
// @access  Private/Admin
const markAllNotificationsAsRead = async (req, res, next) => {
    try {
        await Notification.updateMany({ isRead: false }, { $set: { isRead: true } });
        res.status(200).json({ message: 'All notifications marked as read.' });
    } catch (error) {
        next(error);
    }
};
// @desc    Get basic dashboard statistics for admin
// @route   GET /api/admin/dashboard-stats
// @access  Private/Admin
const getAdminDashboardStats = async (req, res, next) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalConsumers = await User.countDocuments({ role: 'consumer' });
        const totalManufacturers = await Manufacturer.countDocuments(); // Or User.countDocuments({ role: 'manufacturer' })
        const pendingManufacturers = await Manufacturer.countDocuments({ verificationStatus: 'pending' });
        const approvedManufacturers = await Manufacturer.countDocuments({ verificationStatus: 'approved' });

        const totalProducts = await Product.countDocuments();
        const activeProducts = await Product.countDocuments({ isActive: true });

        const totalCategories = await Category.countDocuments();
        // const totalReviews = await Review.countDocuments(); // If you have Review model imported

        const unreadNotifications = await Notification.countDocuments({ isRead: false });


        res.status(200).json({
            users: {
                total: totalUsers,
                consumers: totalConsumers,
                manufacturers: totalManufacturers, // This is count from Manufacturer collection
            },
            manufacturersVerification: {
                pending: pendingManufacturers,
                approved: approvedManufacturers,
            },
            products: {
                total: totalProducts,
                active: activeProducts,
            },
            categories: {
                total: totalCategories,
            },
            notifications: {
                unread: unreadNotifications,
            }
            // reviews: { total: totalReviews } // If added
        });
    } catch (error) {
        next(error);
    }
};  



module.exports = {
    getAllManufacturersAdmin,
    getManufacturerByIdAdmin,
    updateManufacturerAdmin,
    getAllUsersAdmin,
    getUserByIdAdmin,
    updateUserAdmin,
    deleteUserAdmin,
    getAdminNotifications,
    updateNotificationStatus,
    markAllNotificationsAsRead, 
    getAdminDashboardStats, 
};