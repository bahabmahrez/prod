
const nodemailer = require('nodemailer');



const transporter = nodemailer.createTransport({
    host: 'smtp.sendgrid.net',
    port: 587,
    secure: false,
    auth: {
        user: 'apikey',
        pass: process.env.SENDGRID_API_KEY,
    },




});


const sendEmail = async ({ to, subject, text, html }) => {
    if (!process.env.SENDGRID_API_KEY || !process.env.EMAIL_FROM_ADDRESS) {
        console.error('Email service not configured. Missing SENDGRID_API_KEY or EMAIL_FROM_ADDRESS in .env');


        return Promise.reject(new Error('Email service not configured.'));
    }

    const mailOptions = {
        from: `"ProductWise" <${process.env.EMAIL_FROM_ADDRESS}>`,
        to: to,
        subject: subject,
        text: text,
        html: html,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent: %s', info.messageId);
        return info;
    } catch (error) {
        console.error('Error sending email:', error);


        throw error;
    }
};

module.exports = { sendEmail };