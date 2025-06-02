// controllers/manufacturer.controller.js
const Manufacturer = require('../models/Manufacturer.model');
const User = require('../models/User.model'); // To populate user details
const fs = require('fs');
const path = require('path');
const { documentsDir } = require('../middleware/upload.middleware');


// @desc    Get current manufacturer's profile
// @route   GET /api/manufacturers/me
// @access  Private/Manufacturer
const getMyManufacturerProfile = async (req, res, next) => {
    try {
        if (req.user.role !== 'manufacturer') {
            res.status(403);
            return next(new Error('User is not a manufacturer.'));
        }
        const manufacturerProfile = await Manufacturer.findOne({ userAccount: req.user._id })
            .populate('userAccount', 'firstName lastName username email role isActive'); // Populate relevant user fields

        if (!manufacturerProfile) {
            res.status(404);
            return next(new Error('Manufacturer profile not found. Please complete your registration.'));
        }
        res.status(200).json(manufacturerProfile);
    } catch (error) {
        next(error);
    }
};

// @desc    Update current manufacturer's profile (company details)
// @route   PUT /api/manufacturers/me
// @access  Private/Manufacturer
const updateMyManufacturerProfile = async (req, res, next) => {
    const { companyName, companyAddress, companyEmail, companyPhone, website } = req.body;
    try {
        if (req.user.role !== 'manufacturer') {
            res.status(403);
            return next(new Error('User is not a manufacturer.'));
        }
        const manufacturerProfile = await Manufacturer.findOne({ userAccount: req.user._id });

        if (!manufacturerProfile) {
            res.status(404);
            return next(new Error('Manufacturer profile not found.'));
        }

        // Prevent changing companyName if already approved (business rule, optional)
        // if (manufacturerProfile.verificationStatus === 'approved' && companyName && companyName !== manufacturerProfile.companyName) {
        //     res.status(400);
        //     return next(new Error('Company name cannot be changed after approval. Contact admin.'));
        // }

        manufacturerProfile.companyName = companyName || manufacturerProfile.companyName;
        if (companyAddress) manufacturerProfile.companyAddress = { ...manufacturerProfile.companyAddress, ...companyAddress };
        manufacturerProfile.companyEmail = companyEmail || manufacturerProfile.companyEmail;
        manufacturerProfile.companyPhone = companyPhone || manufacturerProfile.companyPhone;
        manufacturerProfile.website = website !== undefined ? website : manufacturerProfile.website; // Allow clearing website

        // Manufacturer cannot change verificationStatus or adminRemarks
        // Documents are handled by a separate endpoint

        const updatedProfile = await manufacturerProfile.save();
        res.status(200).json(updatedProfile);
    } catch (error) {
        next(error);
    }
};

// @desc    Upload a document for the current manufacturer
// @route   POST /api/manufacturers/me/documents
// @access  Private/Manufacturer
const uploadManufacturerDocument = async (req, res, next) => {
    try {
        // 1. Check if req.user exists and is a manufacturer (from 'protect' and 'authorize' middleware)
        if (!req.user || req.user.role !== 'manufacturer') { // Redundant if authorize middleware is used, but good defense
            res.status(403);
            return next(new Error('User is not authorized or not a manufacturer.'));
        }

        // 2. Find the manufacturer profile
        const manufacturerProfile = await Manufacturer.findOne({ userAccount: req.user._id });
        if (!manufacturerProfile) {
            // If file was uploaded but profile not found, delete the orphaned file
            if (req.file && req.file.path) {
                try { fs.unlinkSync(req.file.path); } catch (e) { console.error("Orphaned file deleted:", e); }
            }
            res.status(404);
            return next(new Error('Manufacturer profile not found.'));
        }

        // 3. Check if a file was actually uploaded by multer
        if (!req.file) { // req.file is populated by multer if upload is successful
            res.status(400);
            return next(new Error('No document file was uploaded. Multer did not process a file.'));
        }

        // 4. Get documentType from req.body (populated by multer for non-file fields in FormData)
        const { documentType } = req.body;
        if (!documentType) {
            // If no document type, delete uploaded file to prevent orphaned files
            fs.unlinkSync(req.file.path); // req.file.path is where multer saved it
            res.status(400);
            return next(new Error('Document type is required.'));
        }

        // 5. Construct the new document object
        const newDocument = {
            fileName: req.file.filename, // filename as generated by multer
            filePath: `/uploads/documents/${req.file.filename}`, // Relative path for serving/access
            documentType: documentType,
            uploadedAt: new Date()
            // _id will be auto-generated by Mongoose for the sub-document
        };

        // 6. Add the new document to the manufacturer's documents array
        manufacturerProfile.documents.push(newDocument);

        // 7. Update verificationStatus if needed
        if (['rejected', 'resubmit_required'].includes(manufacturerProfile.verificationStatus)) {
            manufacturerProfile.verificationStatus = 'pending';
            manufacturerProfile.adminRemarks = manufacturerProfile.adminRemarks
                ? `${manufacturerProfile.adminRemarks} [Documents re-submitted on ${new Date().toLocaleDateString()}]`
                : `Documents resubmitted on ${new Date().toLocaleDateString()}.`;
        }

        // 8. Save the updated manufacturer profile
        const updatedProfile = await manufacturerProfile.save(); // THIS IS THE KEY STEP TO SAVE TO DB

        // Respond with success
        res.status(201).json({
            message: 'Document uploaded successfully and profile updated.',
            document: updatedProfile.documents[updatedProfile.documents.length -1], // Get the newly added doc with its _id
            profile: updatedProfile // Send the whole updated profile
        });

    } catch (error) {
        // If an error occurs after file upload but before DB save, try to delete the orphaned file
        if (req.file && req.file.path && fs.existsSync(req.file.path)) { // Check if file exists before unlinking
            try {
                fs.unlinkSync(req.file.path);
                console.log('Orphaned file deleted due to error:', req.file.filename);
            } catch (e) {
                console.error("Error attempting to delete orphaned file:", e);
            }
        }
        next(error); // Pass to global error handler
    }
}

// @desc    Delete a document for the current manufacturer
// @route   DELETE /api/manufacturers/me/documents/:docId
// @access  Private/Manufacturer
const deleteManufacturerDocument = async (req, res, next) => {
    try {
        if (req.user.role !== 'manufacturer') {
            res.status(403); return next(new Error('User is not a manufacturer.'));
        }
        const manufacturerProfile = await Manufacturer.findOne({ userAccount: req.user._id });
        if (!manufacturerProfile) {
            res.status(404); return next(new Error('Manufacturer profile not found.'));
        }

        const docId = req.params.docId;
        const documentIndex = manufacturerProfile.documents.findIndex(doc => doc._id.toString() === docId);

        if (documentIndex === -1) {
            res.status(404); return next(new Error('Document not found.'));
        }

        const documentToDelete = manufacturerProfile.documents[documentIndex];

        // Delete file from filesystem
        const filePath = path.join(__dirname, '..', documentToDelete.filePath); // Construct absolute path
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        } else {
            console.warn(`File not found for deletion: ${filePath}`);
        }

        manufacturerProfile.documents.splice(documentIndex, 1);
        await manufacturerProfile.save();

        res.status(200).json({ message: 'Document deleted successfully', profile: manufacturerProfile });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMyManufacturerProfile,
    updateMyManufacturerProfile,
    uploadManufacturerDocument,
    deleteManufacturerDocument,
};