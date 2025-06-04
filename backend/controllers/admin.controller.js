// controllers/admin.controller.js
const Manufacturer = require('../models/Manufacturer.model');
const User = require('../models/User.model');
const Product = require('../models/Product.model');
const Category = require('../models/Category.model'); 
const Notification = require('../models/Notification.model'); 
const { sendEmail } = require('../utils/emailService');

const getAllManufacturersAdmin = async (req, res, next) => {
    try {
        const { status, keyword, page = 1, limit = 10, sortBy = 'createdAt', order = 'desc' } = req.query;
        const query = {};

        if (status) {
            query.verificationStatus = status;
        }
        if (keyword) {

            query.companyName = { $regex: keyword, $options: 'i' };
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const sortOrder = order === 'asc' ? 1 : -1;
        const sortOptions = { [sortBy]: sortOrder };

        // Fetching the data for the current page
        const manufacturers = await Manufacturer.find(query)
            .populate('userAccount', 'firstName lastName username email _id isActive') 
            .sort(sortOptions)
            .skip(skip)
            .limit(parseInt(limit))
            .lean();

        const count = await Manufacturer.countDocuments(query);

        res.status(200).json({ 
            manufacturers: manufacturers,
            count: count,

        });

    } catch (error) {
        console.error('Error in getAllManufacturersAdmin:', error);
        next(error);
    }
};


const getManufacturerByIdAdmin = async (req, res, next) => {
    try {
        const manufacturer = await Manufacturer.findById(req.params.id)
            .populate('userAccount', 'firstName lastName username email role isActive documents'); 

        if (!manufacturer) {
            res.status(404);
            return next(new Error('Manufacturer not found'));
        }
        res.status(200).json(manufacturer);
    } catch (error) {
        next(error);
    }
};


const updateManufacturerAdmin = async (req, res, next) => {
    const { verificationStatus, adminRemarks, companyName, companyEmail, isActiveUser } = req.body;
    const manufacturerId = req.params.id;

    try {
        const manufacturer = await Manufacturer.findById(manufacturerId).populate('userAccount');
        if (!manufacturer) {
            res.status(404);
            return next(new Error('Manufacturer not found'));
        }

        const oldStatus = manufacturer.verificationStatus; 
        if (verificationStatus) manufacturer.verificationStatus = verificationStatus;
        if (adminRemarks !== undefined) manufacturer.adminRemarks = adminRemarks;
        if (companyName) manufacturer.companyName = companyName;
        if (companyEmail) manufacturer.companyEmail = companyEmail;

        if (typeof isActiveUser === 'boolean' && manufacturer.userAccount) {
            manufacturer.userAccount.isActive = isActiveUser;
            await manufacturer.userAccount.save();
        }

        const updatedManufacturer = await manufacturer.save();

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
                        to: manufacturer.userAccount.email, 
                        subject: emailSubject,
                        text: emailText,
                    });
                } catch (emailError) {
                    console.error(`Failed to send status update email to ${manufacturer.userAccount.email}:`, emailError);
                }
            }
        }

        res.status(200).json(updatedManufacturer);
    } catch (error) {
        next(error);
    }
};


const getAllUsersAdmin = async (req, res, next) => {
    try {
        const { role, isActive, keyword } = req.query;
        const query = {};

        if (role) query.role = role;
        if (isActive !== undefined) query.isActive = isActive === 'true';
        if (keyword) {
            query.$or = [  
                { firstName: { $regex: keyword, $options: 'i' } },
                { lastName: { $regex: keyword, $options: 'i' } },
                { username: { $regex: keyword, $options: 'i' } },
                { email: { $regex: keyword, $options: 'i' } },
            ];
        }

         const users = await User.find(query).select('-password').sort({ createdAt: -1 });
        res.status(200).json(users);
    } catch (error) {
        next(error);
    }
};

 
const getUserByIdAdmin = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).select('-password');
        if (!user) {
            res.status(404);
            return next(new Error('User not found'));
        }
         let manufacturerProfile = null;
        if (user.role === 'manufacturer') {
            manufacturerProfile = await Manufacturer.findOne({ userAccount: user._id });
        }
        res.status(200).json({ user, manufacturerProfile });
    } catch (error) {
        next(error);
    }
};
 
const updateUserAdmin = async (req, res, next) => {
    const { role, isActive, firstName, lastName, username, email } = req.body;  
    const userId = req.params.id;

    try {
        const user = await User.findById(userId).select('-password');  
        if (!user) {
            res.status(404);
            return next(new Error('User not found'));
        }

         if (user._id.equals(req.user._id) && (role && role !== 'admin' || isActive === false)) {
            res.status(400);
            return next(new Error('Admin cannot change their own role from admin or deactivate their own account.'));
        }

        if (role) user.role = role;
        if (typeof isActive === 'boolean') user.isActive = isActive;
        if (firstName) user.firstName = firstName;
        if (lastName) user.lastName = lastName;
        if (username) user.username = username;  
        if (email) user.email = email;  
        const updatedUser = await user.save();
        res.status(200).json(updatedUser);
    } catch (error) {
         next(error);
    }
};

 
const deleteUserAdmin = async (req, res, next) => {
    const userId = req.params.id;
    try {
        const user = await User.findById(userId);
        if (!user) {
            res.status(404);
            return next(new Error('User not found'));
        }

         if (user._id.equals(req.user._id)) {
            res.status(400);
            return next(new Error('Admin cannot deactivate their own account.'));
        }

         user.isActive = false;
        await user.save();
        

        res.status(200).json({ message: 'User deactivated successfully' });
 

    } catch (error)
 {
        next(error);
    }
};
 
const getAdminNotifications = async (req, res, next) => {
    try {
        const { isRead, type } = req.query;
        const query = {};

        if (isRead !== undefined) query.isRead = isRead === 'true';
        if (type) query.type = type;

        const notifications = await Notification.find(query)
            .sort({ isRead: 1, createdAt: -1 }) 
            .limit(parseInt(req.query.limit) || 20); 

        const unreadCount = await Notification.countDocuments({ isRead: false });

        res.status(200).json({ notifications, unreadCount });
    } catch (error) {
        next(error);
    }
};
 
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

 
const markAllNotificationsAsRead = async (req, res, next) => {
    try {
        await Notification.updateMany({ isRead: false }, { $set: { isRead: true } });
        res.status(200).json({ message: 'All notifications marked as read.' });
    } catch (error) {
        next(error);
    }
};
 
const getAdminDashboardStats = async (req, res, next) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalConsumers = await User.countDocuments({ role: 'consumer' });
        const totalManufacturers = await Manufacturer.countDocuments(); 
        const pendingManufacturers = await Manufacturer.countDocuments({ verificationStatus: 'pending' });
        const approvedManufacturers = await Manufacturer.countDocuments({ verificationStatus: 'approved' });

        const totalProducts = await Product.countDocuments();
        const activeProducts = await Product.countDocuments({ isActive: true });

        const totalCategories = await Category.countDocuments();
 
        const unreadNotifications = await Notification.countDocuments({ isRead: false });


        res.status(200).json({
            users: {
                total: totalUsers,
                consumers: totalConsumers,
                manufacturers: totalManufacturers, 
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