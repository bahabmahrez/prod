 
const notFound = (req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    res.status(404);
    next(error);  
};

 
const errorHandler = (err, req, res, next) => {
 
    let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    let message = err.message;
 
    if (err.name === 'CastError' && err.kind === 'ObjectId') {
        statusCode = 404;  
        message = `Resource not found. Invalid ID format.`;
    }

     if (err.name === 'ValidationError') {
        statusCode = 400; 
         const messages = Object.values(err.errors).map(val => val.message);
        message = `Validation Error: ${messages.join(', ')}`;
    }

     if (err.code === 11000) {
        statusCode = 400; 
        const field = Object.keys(err.keyValue)[0];
        message = `Duplicate field value entered for '${field}'. Please use another value.`;
    }

     if (err.message === 'Not authorized, token failed' ||
        err.message === 'Not authorized, no token' ||
        err.message === 'Not authorized, token format invalid' ||
        err.message === 'Not authorized, user not found' ||
        err.message === 'User account is inactive.') {
        statusCode = res.statusCode || 401;  
    }

 
     res.status(statusCode).json({
        message: message,
         stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
};

module.exports = { notFound, errorHandler };