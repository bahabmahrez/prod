// models/Manufacturer.model.js
const mongoose = require('mongoose');

const manufacturerSchema = new mongoose.Schema(
    {
        // Link to the User account that owns this manufacturer profile
        userAccount: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User', // Reference to the User model
            unique: true, // Each user can only have one manufacturer profile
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
        companyEmail: { // Official company contact email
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
        // For verification process
        verificationStatus: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'resubmit_required'],
            default: 'pending',
        },
        documents: [ // Array to store paths or IDs of uploaded documents
            {
                fileName: String,
                filePath: String, // Could be a URL to S3 or local path
                uploadedAt: { type: Date, default: Date.now },
                documentType: String, // e.g., 'business_license', 'tax_id'
            }
        ],
        adminRemarks: String, // Notes from admin during verification
    },
    {
        timestamps: true,
    }
);

const Manufacturer = mongoose.model('Manufacturer', manufacturerSchema);

module.exports = Manufacturer;