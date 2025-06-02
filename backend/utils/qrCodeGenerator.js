// utils/qrCodeGenerator.js
const QRCode = require('qrcode');

// Generates a QR code image as a Data URL (base64 string)
const generateQRCodeDataURL = async (textToEncode) => {
    try {
        const qrCodeDataURL = await QRCode.toDataURL(textToEncode, {
            errorCorrectionLevel: 'H', // High error correction
            type: 'image/png',
            margin: 2,
            // color: {
            //     dark:"#000000", // Black dots
            //     light:"#FFFFFF" // White background
            // }
        });
        return qrCodeDataURL;
    } catch (err) {
        console.error('Error generating QR code:', err);
        throw new Error('Failed to generate QR code');
    }
};

// If you need to save to a file (less common for dynamic generation for display)
// const generateQRCodeFile = async (textToEncode, filePath) => {
//     try {
//         await QRCode.toFile(filePath, textToEncode, {
//             errorCorrectionLevel: 'H',
//             type: 'png',
//         });
//         return filePath;
//     } catch (err) {
//         console.error('Error generating QR code file:', err);
//         throw new Error('Failed to generate QR code file');
//     }
// };

module.exports = {
    generateQRCodeDataURL,
    // generateQRCodeFile,
};