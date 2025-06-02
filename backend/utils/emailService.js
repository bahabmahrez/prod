// utils/emailService.js
const nodemailer = require('nodemailer');

// Configure the transporter using SendGrid (or your chosen provider's SMTP details)
// For SendGrid, the 'user' is 'apikey' and 'pass' is the API key itself.
const transporter = nodemailer.createTransport({
    host: 'smtp.sendgrid.net', // SendGrid SMTP server
    port: 587, // Or 465 if using SSL
    secure: false, // true for 465, false for other ports (like 587 with STARTTLS)
    auth: {
        user: 'apikey', // This is literally the string 'apikey' for SendGrid
        pass: process.env.SENDGRID_API_KEY,
    },
    // Optional: Add TLS configuration if needed, though often not necessary for standard setups
    // tls: {
    //     rejectUnauthorized: false // Set to true in production if you have a valid CA cert
    // }
});

/**
 * Sends an email.
 * @param {string} to - Recipient's email address.
 * @param {string} subject - Email subject.
 * @param {string} text - Plain text body of the email.
 * @param {string} [html] - Optional HTML body of the email.
 * @returns {Promise<object>} - Promise resolving to the info object from Nodemailer.
 */
const sendEmail = async ({ to, subject, text, html }) => {
    if (!process.env.SENDGRID_API_KEY || !process.env.EMAIL_FROM_ADDRESS) {
        console.error('Email service not configured. Missing SENDGRID_API_KEY or EMAIL_FROM_ADDRESS in .env');
        // In a real app, you might throw an error or handle this more gracefully
        // For now, we'll just log and prevent sending.
        return Promise.reject(new Error('Email service not configured.'));
    }

    const mailOptions = {
        from: `"ProductWise" <${process.env.EMAIL_FROM_ADDRESS}>`, // Sender address (must be verified in SendGrid)
        to: to, // List of receivers
        subject: subject, // Subject line
        text: text, // Plain text body
        html: html, // HTML body (optional)
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent: %s', info.messageId);
        return info;
    } catch (error) {
        console.error('Error sending email:', error);
        // Depending on the error, you might want to retry or log more details
        // For critical emails, consider a retry mechanism or queue.
        throw error; // Re-throw to be caught by the caller
    }
};

module.exports = { sendEmail };