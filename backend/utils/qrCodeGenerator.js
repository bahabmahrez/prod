
const QRCode = require('qrcode');


const generateQRCodeDataURL = async (textToEncode) => {
    try {
        const qrCodeDataURL = await QRCode.toDataURL(textToEncode, {
            errorCorrectionLevel: 'H',
            type: 'image/png',
            margin: 2,




        });
        return qrCodeDataURL;
    } catch (err) {
        console.error('Error generating QR code:', err);
        throw new Error('Failed to generate QR code');
    }
};















module.exports = {
    generateQRCodeDataURL,

};