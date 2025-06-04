 const multer = require('multer');
const path = require('path');
const fs = require('fs');

 const uploadsDir = path.join(__dirname, '../uploads');  
const documentsDir = path.join(uploadsDir, 'documents');

if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}
if (!fs.existsSync(documentsDir)) {
    fs.mkdirSync(documentsDir);
}

 const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, documentsDir); 
    },
    filename: function (req, file, cb) {
         
        cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
    }
});

 
function checkFileType(file, cb) {
     const filetypes = /jpeg|jpg|png|pdf|doc|docx/;
     const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
     const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb('Error: PDFs, Docs, and Images Only!');  
    }
}

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, 
    fileFilter: function (req, file, cb) {
        checkFileType(file, cb);
    }
});

 const uploadSingleDocument = upload.single('documentFile'); 

module.exports = { uploadSingleDocument, documentsDir };  