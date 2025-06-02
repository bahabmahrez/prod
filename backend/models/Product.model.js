// models/Product.model.js
const mongoose = require('mongoose');

// Sub-schema for structured environmental certifications
const environmentalCertificationSchema = new mongoose.Schema({
    name: String,
    issuer: String,
    certId: String,
    validUntil: Date,
    linkToCert: String // URL to the certificate document/page
}, { _id: false }); // _id: false as we likely don't need to query/update certs by their own _id

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Product name is required'],
            trim: true,
        },
        description: {
            type: String,
            required: [true, 'Product description is required'],
        },
        manufacturer: { // Link to Manufacturer
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'Manufacturer',
        },
        category: { // Link to Category
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: [true, 'Product category is required'],
        },
        sku: {
            type: String,
            trim: true,
        },
        images: [
            {
                url: String,
                caption: String,
                _id: false // Optional: if you don't need individual _id for images
            },
        ],
        qrCodeData: { // Data for QR code, often product._id
            type: String,
        },
        origin: { // Country/region of origin
            type: String,
            trim: true,
        },
        composition: [ // Material composition
            {
                material: String,
                percentage: Number,
                _id: false // Optional: if you don't need individual _id for composition items
            }
        ],
        // OLD certifications: [String] field is REMOVED
        price: {
            amount: Number,
            currency: String,
        },
        isActive: { // For product visibility / soft delete
            type: Boolean,
            default: true,
        },

        // --- NEW DPP FIELDS (Grouped under dppInformation) ---
        dppInformation: {
            carbonFootprint: {
                value: Number,
                unit: String, // e.g., "kg CO2eq"
                assessmentMethod: String, // e.g., "ISO 14067", "GHG Protocol"
            },
            waterUsage: {
                value: Number,
                unit: String, // e.g., "Liters"
                assessmentMethod: String,
            },
            recycledContentPercentage: {
                type: Number,
                min: 0,
                max: 100,
            },
            recyclabilityInformation: String, // Text description
            renewableEnergyUsagePercentage: { // In manufacturing
                type: Number,
                min: 0,
                max: 100,
            },
            // Using the defined sub-schema for structured certifications
            environmentalCertifications: [environmentalCertificationSchema],
            
            // Link to the manufacturer-uploaded compliance document (e.g., PDF on Google Drive)
            dppComplianceDocumentLink: String,
        }
        // --- END NEW DPP FIELDS ---
    },
    {
        timestamps: true, // Adds createdAt and updatedAt
    }
);

// Optional: Pre-save hook to ensure qrCodeData is set (if based on _id)
// productSchema.pre('save', function(next) {
//     if (this.isNew && !this.qrCodeData) {
//         this.qrCodeData = this._id.toString();
//     }
//     next();
// });

const Product = mongoose.model('Product', productSchema);

module.exports = Product;