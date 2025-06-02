// controllers/auth.controller.js
const User = require('../models/User.model');
const Manufacturer = require('../models/Manufacturer.model'); 
const Notification = require('../models/Notification.model');
const generateToken = require('../utils/generateToken');
const { sendEmail } = require('../utils/emailService'); 
const fs = require('fs'); // Make sure fs is required for file deletion
const path = require('path');
const crypto = require('crypto'); 
// @desc    Register a new user (consumer or manufacturer)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
    // Ensure multer's uploadSingleDocument is used on this route
    // req.file will be populated by multer
    // req.body will contain text fields from FormData (like documentType)

    const {
        firstName, lastName, username, email, password, role, // User fields
        companyName, companyAddress, companyEmail, companyPhone, website, // Company fields
        documentType // This should come from req.body if sent as a text field alongside the file
    } = req.body;


    try {
        // Basic validation (you might have more)
        if (!firstName || !lastName || !username || !email || !password || !role) {
            res.status(400);
            throw new Error('Please provide all required user fields.');
        }
        if (role === 'manufacturer' && !companyName) {
            res.status(400);
            throw new Error('Company name is required for manufacturer registration.');
        }

        const userExists = await User.findOne({ $or: [{ email }, { username }] });
        if (userExists) {
            res.status(400);
            // If a file was uploaded but user exists, delete the orphaned file
            if (req.file && req.file.path && fs.existsSync(req.file.path)) {
                try { fs.unlinkSync(req.file.path); } catch (e) { console.error("Orphaned file deleted (user exists):", e); }
            }
            throw new Error('User with this email or username already exists');
        }

        const newUser = await User.create({
            firstName, lastName, username, email, password, role,
        });

        let manufacturerProfile = null; // Initialize

        if (newUser && role === 'manufacturer') {
            const companyExists = await Manufacturer.findOne({ companyName });
            if (companyExists) {
                await User.findByIdAndDelete(newUser._id); // Rollback user
                // If a file was uploaded but company exists, delete the orphaned file
                if (req.file && req.file.path && fs.existsSync(req.file.path)) {
                    try { fs.unlinkSync(req.file.path); } catch (e) { console.error("Orphaned file deleted (company exists):", e); }
                }
                res.status(400);
                throw new Error('A manufacturer with this company name already exists.');
            }

            const manufacturerDataForCreation = {
                userAccount: newUser._id,
                companyName,
                // companyAddress needs to be parsed if sent as individual fields
                companyAddress: { // Construct the object here
                street: req.body['companyAddress[street]'] || '',
                city: req.body['companyAddress[city]'] || '',
                state: req.body['companyAddress[state]'] || '',
                postalCode: req.body['companyAddress[postalCode]'] || '',
                country: req.body['companyAddress[country]'] || ''
            },
                companyEmail,
                companyPhone,
                website,
                verificationStatus: 'pending',
                documents: [] // Initialize documents array
            };

            // Add uploaded document if present
            if (req.file) {
                const actualDocumentType = documentType || 'Initial Verification Document'; // Use documentType from body or default
                const newDoc = {
                    fileName: req.file.filename,
                    filePath: `/uploads/documents/${req.file.filename}`,
                    documentType: actualDocumentType,
                    uploadedAt: new Date()
                };
                manufacturerDataForCreation.documents.push(newDoc);
                console.log('Document prepared for initial manufacturer creation:', newDoc);
            } else {
                console.log('No document file uploaded during initial manufacturer registration.');
                // You might want to make a document mandatory for manufacturers here
                // if (role === 'manufacturer' && !req.file) {
                //     await User.findByIdAndDelete(newUser._id); // Rollback user
                //     res.status(400);
                //     throw new Error('Verification document is required for manufacturer registration.');
                // }
            }

            manufacturerProfile = await Manufacturer.create(manufacturerDataForCreation);

            if (!manufacturerProfile) {
                await User.findByIdAndDelete(newUser._id); // Rollback user
                // If file was uploaded but Manufacturer.create failed, delete the orphaned file
                if (req.file && req.file.path && fs.existsSync(req.file.path)) {
                    try { fs.unlinkSync(req.file.path); } catch (e) { console.error("Orphaned file deleted (manu create failed):", e); }
                }
                res.status(500);
                throw new Error('Failed to create manufacturer profile.');
            }

            // Create Notification for Admin
            try {
                await Notification.create({
                    type: 'new_manufacturer_registration',
                    message: `New manufacturer '${manufacturerProfile.companyName}' (${newUser.username}) registered and is awaiting verification.`,
                    relatedEntity: { id: manufacturerProfile._id, modelType: 'Manufacturer' }
                });
            } catch (notificationError) {
                console.error('Failed to create new manufacturer registration notification:', notificationError);
            }
        }

        const token = generateToken(res, newUser._id, newUser.role);
        try {
            await sendEmail({
                to: newUser.email,
                subject: 'Welcome to ProductWise!',
                text: `Hi ${newUser.firstName},\n\nWelcome to ProductWise! We're excited to have you on board.\n\nThanks,\nThe ProductWise Team`,
                // You can also add an HTML version:
                // html: `<p>Hi ${newUser.firstName},</p><p>Welcome to ProductWise! We're excited to have you on board.</p><p>Thanks,<br>The ProductWise Team</p>`
            });
        } catch (emailError) {
            console.error(`Failed to send welcome email to ${newUser.email}:`, emailError);
            // Decide if this should block the response or just be logged.
            // For a welcome email, it's usually okay to proceed even if it fails.
        }
        res.status(201).json({
            _id: newUser._id,
            firstName: newUser.firstName,
            lastName: newUser.lastName,
            username: newUser.username,
            email: newUser.email,
            role: newUser.role,
            token: token,
            ...(manufacturerProfile && { manufacturerDetails: manufacturerProfile }),
        });
        

    } catch (error) {
        // Generic error handling, ensure orphaned file is deleted if req.file exists
        // and the error isn't one of the specific cases above that already handled file deletion.
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
            // Check if the error source already handled file deletion
            const fileDeletionHandledMessages = [
                'User with this email or username already exists',
                'A manufacturer with this company name already exists.',
                'Failed to create manufacturer profile.'
                // 'Verification document is required for manufacturer registration.' // if you add this check
            ];
            if (!fileDeletionHandledMessages.includes(error.message)) {
                try {
                    fs.unlinkSync(req.file.path);
                    console.log('Orphaned file deleted due to general error in registration:', req.file.filename);
                } catch (e) {
                    console.error("Error attempting to delete orphaned file in general catch:", e);
                }
            }
        }
        next(error);
    }
};
// @desc    Authenticate user & get token (Login)
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
    const { emailOrUsername, password } = req.body;

    try {
        if (!emailOrUsername || !password) {
            res.status(400);
            throw new Error('Please provide email/username and password');
        }

        // Find user by email or username
        // Important: retrieve password for comparison
        const user = await User.findOne({
            $or: [{ email: emailOrUsername.toLowerCase() }, { username: emailOrUsername.toLowerCase() }],
        }).select('+password');

        if (user && (await user.matchPassword(password))) {
            const token = generateToken(res, user._id, user.role); // Sets cookie and returns token

            let manufacturerDetails = null;
            if (user.role === 'manufacturer') {
                manufacturerDetails = await Manufacturer.findOne({ userAccount: user._id });
            }

            res.json({
                _id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                username: user.username,
                email: user.email,
                role: user.role,
                token: token, // Send token in response for mobile/non-cookie clients
                ...(manufacturerDetails && { manufacturerDetails }),
            });
        } else {
            res.status(401); // Unauthorized
            throw new Error('Invalid email/username or password');
        }
    } catch (error) {
        console.error(error);
        next(error);
        // next(error);
    }
};

// @desc    Logout user / clear cookie
// @route   POST /api/auth/logout
// @access  Private (user must be logged in)
const logoutUser = (req, res) => {
    res.cookie('jwt', '', { // Clear the cookie
        httpOnly: true,
        expires: new Date(0), // Set expiry to past date
        secure: process.env.NODE_ENV !== 'development',
        sameSite: 'strict',
    });
    res.status(200).json({ message: 'Logged out successfully' });
};

// @desc    Get current user profile (e.g., for client to verify token)
// @route   GET /api/auth/me
// @access  Private (user must be logged in)
const getMe = async (req, res, next) => {
    // This route will be protected, and req.user will be populated by auth middleware
    // For now, let's assume req.user is populated. We will create this middleware next.
    try {
        if (req.user) {
            let manufacturerDetails = null;
            if (req.user.role === 'manufacturer') {
                manufacturerDetails = await Manufacturer.findOne({ userAccount: req.user._id });
            }
            res.json({
                _id: req.user._id,
                firstName: req.user.firstName,
                lastName: req.user.lastName,
                username: req.user.username,
                email: req.user.email,
                role: req.user.role,
                ...(manufacturerDetails && { manufacturerDetails }),
            });
        } else {
            res.status(404);
            // throw new Error('User not found'); // This shouldn't happen if middleware works
            // next(new Error('User not found'));
            res.status(401).json({ message: 'Not authorized, user data not available' });
        }
    } catch (error) {
        next(error); 
        
    }
};
const requestPasswordReset = async (req, res, next) => {
    const { email } = req.body;

    if (!email) {
        res.status(400);
        return next(new Error('Please provide an email address.'));
    }

    try {
        const user = await User.findOne({ email: email.toLowerCase() });

        if (user && user.isActive) {
            // Generate and set reset token (method now on User model)
            const resetToken = user.getResetPasswordToken();
            await user.save({ validateBeforeSave: false }); // Skip validation to only save reset token fields

            // Create reset URL for the frontend
            // The frontend URL should be configurable, e.g., from .env
            const frontendBaseUrl = process.env.FRONTEND_URL_WEB || 'http://localhost:4200';
            const resetUrl = `${frontendBaseUrl}/auth/reset-password?token=${resetToken}`;

            const message = `You are receiving this email because you (or someone else) has requested the reset of a password for your ProductWise account.\nPlease click on the following link, or paste this into your browser to complete the process within 10 minutes of receiving it:\n\n${resetUrl}\n\nIf you did not request this, please ignore this email and your password will remain unchanged.`;

            try {
                await sendEmail({
                    to: user.email,
                    subject: 'ProductWise - Password Reset Request',
                    text: message,
                });
            } catch (emailError) {
                console.error('Error sending password reset email:', emailError);
                // Even if email fails, don't tell the user. Just clear the token fields to prevent misuse.
                user.passwordResetToken = undefined;
                user.passwordResetExpires = undefined;
                await user.save({ validateBeforeSave: false });
                // Do not throw error to client here to prevent enumeration
            }
        }

        // Always send a generic success message to prevent email enumeration
        res.status(200).json({
            message: 'If an account with that email exists, a password reset link has been sent.',
        });

    } catch (error) {
        // Generic error, don't expose details unless it's a known safe error
        console.error('Server error in requestPasswordReset:', error);
        // Ensure we don't leak info if something unexpected happens with DB
        res.status(200).json({ // Still send a generic message
            message: 'If an account with that email exists, a password reset link has been sent.',
        });
        // next(error); // Or call next(error) for global error handler if preferred for logging
    }
};

// @desc    Reset password using token
// @route   POST /api/auth/reset-password/:token
// @access  Public
const resetPassword = async (req, res, next) => {
    const { password } = req.body;
    const resetTokenFromParams = req.params.token;

    if (!password) {
        res.status(400);
        return next(new Error('Please provide a new password.'));
    }
    if (!resetTokenFromParams) {
        res.status(400);
        return next(new Error('Reset token is missing.'));
    }

    try {
        // Hash the token from params to compare with stored hashed token
        const hashedToken = crypto
            .createHash('sha256')
            .update(resetTokenFromParams)
            .digest('hex');

        const user = await User.findOne({
            passwordResetToken: hashedToken,
            passwordResetExpires: { $gt: Date.now() }, // Check if token is not expired
        });

        if (!user) {
            res.status(400); // Or 401
            return next(new Error('Invalid or expired password reset token. Please request a new one.'));
        }

        // Set new password (it will be hashed by the pre-save hook)
        user.password = password;
        user.passwordResetToken = undefined; // Clear the token
        user.passwordResetExpires = undefined; // Clear expiry

        await user.save(); // This will trigger the pre-save hook for password hashing

        // Optional: Log the user in automatically and send a new JWT, or just confirm success
        // For simplicity, just confirm success. User can log in with new password.

        // Send confirmation email (optional)
        try {
            await sendEmail({
                to: user.email,
                subject: 'ProductWise - Your Password Has Been Reset',
                text: `Hello ${user.firstName},\n\nThis is a confirmation that the password for your ProductWise account ${user.email} has just been changed.\n\nIf you did not make this change, please contact support immediately.\n\nThanks,\nThe ProductWise Team`,
            });
        } catch (emailError) {
            console.error('Error sending password changed confirmation email:', emailError);
        }


        res.status(200).json({ message: 'Password reset successful. You can now log in with your new password.' });

    } catch (error) {
        next(error);
    }
};


module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    requestPasswordReset, 
    resetPassword,        
};

