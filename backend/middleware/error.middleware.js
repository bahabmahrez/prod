// middleware/error.middleware.js

// Middleware for handling 404 Not Found errors
const notFound = (req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    res.status(404);
    next(error); // Pass the error to the global error handler
};

// Global error handling middleware
// This middleware should be the last piece of middleware added to your app
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    // Sometimes an error might come with a statusCode already set
    // (e.g., from a controller throwing an error after res.status(400))
    // If not, default to 500 (Internal Server Error)
    let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    let message = err.message;

    // Mongoose specific error handling (optional, but good for user-friendly messages)
    // 1. CastError (Invalid ObjectId)
    if (err.name === 'CastError' && err.kind === 'ObjectId') {
        statusCode = 404; // Or 400 Bad Request
        message = `Resource not found. Invalid ID format.`;
    }

    // 2. ValidationError (Mongoose validation failed)
    if (err.name === 'ValidationError') {
        statusCode = 400; // Bad Request
        // Consolidate multiple validation error messages
        const messages = Object.values(err.errors).map(val => val.message);
        message = `Validation Error: ${messages.join(', ')}`;
    }

    // 3. Duplicate Key Error (e.g., unique field like email or username)
    if (err.code === 11000) {
        statusCode = 400; // Bad Request
        const field = Object.keys(err.keyValue)[0];
        message = `Duplicate field value entered for '${field}'. Please use another value.`;
    }

    // For JWT errors specifically (from auth.middleware.js)
    if (err.message === 'Not authorized, token failed' ||
        err.message === 'Not authorized, no token' ||
        err.message === 'Not authorized, token format invalid' ||
        err.message === 'Not authorized, user not found' ||
        err.message === 'User account is inactive.') {
        statusCode = res.statusCode || 401; // Keep original status code (401 or 403)
    }


    // Send a structured JSON error response
    res.status(statusCode).json({
        message: message,
        // Include stack trace only in development mode for debugging
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
};

module.exports = { notFound, errorHandler };