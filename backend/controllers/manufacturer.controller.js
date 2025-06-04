 const Manufacturer = require('../models/Manufacturer.model');
const User = require('../models/User.model'); 
const fs = require('fs');
const path = require('path');
const { documentsDir } = require('../middleware/upload.middleware');


 
const getMyManufacturerProfile = async (req, res, next) => {
    try {
        if (req.user.role !== 'manufacturer') {
            res.status(403);
            return next(new Error('User is not a manufacturer.'));
        }
        const manufacturerProfile = await Manufacturer.findOne({ userAccount: req.user._id })
            .populate('userAccount', 'firstName lastName username email role isActive'); 
        if (!manufacturerProfile) {
            res.status(404);
            return next(new Error('Manufacturer profile not found. Please complete your registration.'));
        }
        res.status(200).json(manufacturerProfile);
    } catch (error) {
        next(error);
    }
};

 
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

       

        manufacturerProfile.companyName = companyName || manufacturerProfile.companyName;
        if (companyAddress) manufacturerProfile.companyAddress = { ...manufacturerProfile.companyAddress, ...companyAddress };
        manufacturerProfile.companyEmail = companyEmail || manufacturerProfile.companyEmail;
        manufacturerProfile.companyPhone = companyPhone || manufacturerProfile.companyPhone;
        manufacturerProfile.website = website !== undefined ? website : manufacturerProfile.website;  
 
        const updatedProfile = await manufacturerProfile.save();
        res.status(200).json(updatedProfile);
    } catch (error) {
        next(error);
    }
};
 
const uploadManufacturerDocument = async (req, res, next) => {
    try {
         if (!req.user || req.user.role !== 'manufacturer') {  
            res.status(403);
            return next(new Error('User is not authorized or not a manufacturer.'));
        }
 
         const manufacturerProfile = await Manufacturer.findOne({ userAccount: req.user._id });
        if (!manufacturerProfile) {
             if (req.file && req.file.path) {
                try { fs.unlinkSync(req.file.path); } catch (e) { console.error("Orphaned file deleted:", e); }
            }
            res.status(404);
            return next(new Error('Manufacturer profile not found.'));
        }

         if (!req.file) { 
            res.status(400);
            return next(new Error('No document file was uploaded. Multer did not process a file.'));
        }

         const { documentType } = req.body;
        if (!documentType) {
             fs.unlinkSync(req.file.path);  
            res.status(400);
            return next(new Error('Document type is required.'));
        }

         const newDocument = {
            fileName: req.file.filename,  
            filePath: `/uploads/documents/${req.file.filename}`, 
            documentType: documentType,
            uploadedAt: new Date()
         };

         manufacturerProfile.documents.push(newDocument);

         if (['rejected', 'resubmit_required'].includes(manufacturerProfile.verificationStatus)) {
            manufacturerProfile.verificationStatus = 'pending';
            manufacturerProfile.adminRemarks = manufacturerProfile.adminRemarks
                ? `${manufacturerProfile.adminRemarks} [Documents re-submitted on ${new Date().toLocaleDateString()}]`
                : `Documents resubmitted on ${new Date().toLocaleDateString()}.`;
        }

         const updatedProfile = await manufacturerProfile.save();  
        // Respond with success
        res.status(201).json({
            message: 'Document uploaded successfully and profile updated.',
            document: updatedProfile.documents[updatedProfile.documents.length -1],  
            profile: updatedProfile  
        });

    } catch (error) {
         if (req.file && req.file.path && fs.existsSync(req.file.path)) {  
            try {
                fs.unlinkSync(req.file.path);
                console.log('Orphaned file deleted due to error:', req.file.filename);
            } catch (e) {
                console.error("Error attempting to delete orphaned file:", e);
            }
        }
        next(error); 
    }
}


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

        const filePath = path.join(__dirname, '..', documentToDelete.filePath); 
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