
const express = require('express');
const {
    getMyManufacturerProfile,
    updateMyManufacturerProfile,
    uploadManufacturerDocument,
    deleteManufacturerDocument,
} = require('../controllers/manufacturer.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { uploadSingleDocument } = require('../middleware/upload.middleware');

const router = express.Router();


router.route('/me')
    .get(protect, authorize('manufacturer'), getMyManufacturerProfile)
    .put(protect, authorize('manufacturer'), updateMyManufacturerProfile);

router.route('/me/documents')
    .post(protect, authorize('manufacturer'), uploadSingleDocument, uploadManufacturerDocument);
router.route('/me/documents/:docId')
    .delete(protect, authorize('manufacturer'), deleteManufacturerDocument);

module.exports = router;