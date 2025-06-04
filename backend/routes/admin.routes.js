
const express = require('express');
const {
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
} = require('../controllers/admin.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();


router.route('/manufacturers')
    .get(protect, authorize('admin'), getAllManufacturersAdmin);

router.route('/manufacturers/:id')
    .get(protect, authorize('admin'), getManufacturerByIdAdmin)
    .put(protect, authorize('admin'), updateManufacturerAdmin);


router.route('/users')
    .get(protect, authorize('admin'), getAllUsersAdmin);

router.route('/users/:id')
    .get(protect, authorize('admin'), getUserByIdAdmin)
    .put(protect, authorize('admin'), updateUserAdmin)
    .delete(protect, authorize('admin'), deleteUserAdmin);

router.route('/notifications')
    .get(protect, authorize('admin'), getAdminNotifications);

router.route('/notifications/mark-all-read')
    .put(protect, authorize('admin'), markAllNotificationsAsRead);

router.route('/notifications/:id')
    .put(protect, authorize('admin'), updateNotificationStatus);
router.route('/dashboard-stats')
    .get(protect, authorize('admin'), getAdminDashboardStats);


module.exports = router;