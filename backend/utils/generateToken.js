// utils/generateToken.js
const jwt = require('jsonwebtoken');

const generateToken = (res, userId, userRole) => {
    const token = jwt.sign({ userId, role: userRole }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '30d',
    });

    // Set JWT as an HTTP-Only cookie for security
    // This is a common practice for web applications. For mobile, you might just return the token in the JSON.
    res.cookie('jwt', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV !== 'development', // Use secure cookies in production
        sameSite: 'strict', // Prevent CSRF attacks
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days (matches token expiry)
    });

    // Also return the token in the response body if needed by client (e.g., mobile app)
    return token;
};

module.exports = generateToken;