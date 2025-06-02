// models/Notification.model.js
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
    {
        // The recipient of the notification, typically an admin or a group of admins.
        // For simplicity, we might not store a specific recipient if all admins see all notifications.
        // Or, you could have a recipient field if notifications are targeted.
        // recipient: {
        //     type: mongoose.Schema.Types.ObjectId,
        //     ref: 'User', // Could be an admin user
        // },
        type: {
            type: String,
            required: true,
            enum: [
                'new_manufacturer_registration', // When a new manufacturer signs up and awaits verification
                'product_report',               // When a consumer reports a product
                'review_report',                // When a consumer reports a review
                'manufacturer_approved',        // Notification to manufacturer (optional, could be email too)
                'manufacturer_rejected',        // Notification to manufacturer (optional, could be email too)
                // Add other types as needed
            ],
        },
        message: { // A human-readable message for the notification
            type: String,
            required: true,
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        // Optional: Link to the relevant entity (e.g., the manufacturer needing verification, the reported product)
        relatedEntity: {
            id: { type: mongoose.Schema.Types.ObjectId },
            modelType: { type: String, enum: ['Manufacturer', 'Product', 'Review', 'User'] } // To know which collection 'id' refers to
        },
        // You could also have a 'triggeredBy' user if an action by one user creates a notification for another
        // triggeredBy: {
        //     type: mongoose.Schema.Types.ObjectId,
        //     ref: 'User'
        // }
    },
    {
        timestamps: true, // Adds createdAt (when notification was generated) and updatedAt
    }
);

// Optional: Index for querying unread notifications efficiently
notificationSchema.index({ isRead: 1, createdAt: -1 });
// Optional: Index for type
notificationSchema.index({ type: 1 });


const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;