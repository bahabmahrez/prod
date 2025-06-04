
const mongoose = require('mongoose');


const environmentalCertificationSchema = new mongoose.Schema({
    name: String,
    issuer: String,
    certId: String,
    validUntil: Date,
    linkToCert: String
}, { _id: false });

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
        manufacturer: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'Manufacturer',
        },
        category: {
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
                _id: false
            },
        ],
        qrCodeData: {
            type: String,
        },
        origin: {
            type: String,
            trim: true,
        },
        composition: [
            {
                material: String,
                percentage: Number,
                _id: false
            }
        ],

        price: {
            amount: Number,
            currency: String,
        },
        isActive: {
            type: Boolean,
            default: true,
        },


        dppInformation: {
            carbonFootprint: {
                value: Number,
                unit: String,
                assessmentMethod: String,
            },
            waterUsage: {
                value: Number,
                unit: String,
                assessmentMethod: String,
            },
            recycledContentPercentage: {
                type: Number,
                min: 0,
                max: 100,
            },
            recyclabilityInformation: String,
            renewableEnergyUsagePercentage: {
                type: Number,
                min: 0,
                max: 100,
            },

            environmentalCertifications: [environmentalCertificationSchema],


            dppComplianceDocumentLink: String,
        }

    },
    {
        timestamps: true,
    }
);



const Product = mongoose.model('Product', productSchema);

module.exports = Product;