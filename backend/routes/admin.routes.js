// routes/admin.routes.js
const express = require('express');
const {
    getAllManufacturersAdmin,
    getManufacturerByIdAdmin,
    updateManufacturerAdmin,
    getAllUsersAdmin,          // <--- IMPORT
    getUserByIdAdmin,          // <--- IMPORT
    updateUserAdmin,           // <--- IMPORT
    deleteUserAdmin,           // <--- IMPORT
    getAdminNotifications,          // <--- IMPORT
    updateNotificationStatus,       // <--- IMPORT
    markAllNotificationsAsRead, 
    getAdminDashboardStats,
} = require('../controllers/admin.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// --- Admin routes for Manufacturer Management ---
router.route('/manufacturers')
    .get(protect, authorize('admin'), getAllManufacturersAdmin);

router.route('/manufacturers/:id')
    .get(protect, authorize('admin'), getManufacturerByIdAdmin)
    .put(protect, authorize('admin'), updateManufacturerAdmin);

// --- Admin routes for User Management ---
router.route('/users')
    .get(protect, authorize('admin'), getAllUsersAdmin); // List all users

router.route('/users/:id')
    .get(protect, authorize('admin'), getUserByIdAdmin)   // Get specific user
    .put(protect, authorize('admin'), updateUserAdmin)    // Update user (role, isActive)
    .delete(protect, authorize('admin'), deleteUserAdmin); // Soft delete user

router.route('/notifications')
    .get(protect, authorize('admin'), getAdminNotifications);

router.route('/notifications/mark-all-read') // Specific route before dynamic :id
    .put(protect, authorize('admin'), markAllNotificationsAsRead);

router.route('/notifications/:id') // This is for a single notification
    .put(protect, authorize('admin'), updateNotificationStatus); // Mark as read/unread
router.route('/dashboard-stats')
    .get(protect, authorize('admin'), getAdminDashboardStats);


module.exports = router;