
const mongoose = require('mongoose');

const manufacturerSchema = new mongoose.Schema(
    {

        userAccount: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
            unique: true,
        },
        companyName: {
            type: String,
            required: [true, 'Please provide the company name'],
            trim: true,
            unique: true,
        },
        companyAddress: {
            street: String,
            city: String,
            state: String,
            postalCode: String,
            country: String,
        },
        companyEmail: {
            type: String,
            trim: true,
            lowercase: true,
            match: [
                /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
                'Please fill a valid email address',
            ],
        },
        companyPhone: {
            type: String,
            trim: true,
        },
        website: {
            type: String,
            trim: true,
        },

        verificationStatus: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'resubmit_required'],
            default: 'pending',
        },
        documents: [
            {
                fileName: String,
                filePath: String,
                uploadedAt: { type: Date, default: Date.now },
                documentType: String,
            }
        ],
        adminRemarks: String,
    },
    {
        timestamps: true,
    }
);

const Manufacturer = mongoose.model('Manufacturer', manufacturerSchema);

module.exports = Manufacturer;