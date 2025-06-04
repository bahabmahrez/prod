
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
    {







        type: {
            type: String,
            required: true,
            enum: [
                'new_manufacturer_registration',
                'product_report',
                'review_report',
                'manufacturer_approved',
                'manufacturer_rejected',

            ],
        },
        message: {
            type: String,
            required: true,
        },
        isRead: {
            type: Boolean,
            default: false,
        },

        relatedEntity: {
            id: { type: mongoose.Schema.Types.ObjectId },
            modelType: { type: String, enum: ['Manufacturer', 'Product', 'Review', 'User'] }
        },





    },
    {
        timestamps: true,
    }
);


notificationSchema.index({ isRead: 1, createdAt: -1 });

notificationSchema.index({ type: 1 });


const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;