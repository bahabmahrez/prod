// middleware/auth.middleware.js
const jwt = require('jsonwebtoken');
const User = require('../models/User.model');
const Manufacturer = require('../models/Manufacturer.model'); // For manufacturerDetails

// --- Middleware to Protect Routes (Requires Authentication) ---
const protect = async (req, res, next) => {
    let token;

    // Read JWT from the httpOnly cookie or Authorization header
    if (req.cookies && req.cookies.jwt) {
        token = req.cookies.jwt;
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
        } catch (error) {
            // console.error('Error splitting Bearer token:', error); // Optional: log only if debugging
            res.status(401);
            return next(new Error('Not authorized, token format invalid'));
        }
    }

    if (!token) {
        res.status(401);
        return next(new Error('Not authorized, no token'));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');

        if (!user) {
            res.status(401);
            return next(new Error('Not authorized, user not found for token'));
        }

        if (!user.isActive) {
            res.status(403); // Forbidden
            return next(new Error('User account is inactive.'));
        }

        // Attach user to request object
        req.user = user;

        // If user is a manufacturer, try to fetch and attach their manufacturerDetails
        if (user.role === 'manufacturer') {
            const manufacturerDetails = await Manufacturer.findOne({ userAccount: user._id });
            if (manufacturerDetails) {
                // Make manufacturerDetails available directly on req.user for convenience in controllers
                // This is a common pattern, but ensure you don't have naming conflicts.
                // Or you could do req.manufacturerProfile = manufacturerDetails;
                req.user.manufacturerDetails = manufacturerDetails;
            }
            // Note: If manufacturerDetails are absolutely required for a specific protected route,
            // that route's controller or a more specific guard should check for req.user.manufacturerDetails.
            // For instance, creating a product requires an approved manufacturer profile.
        }

        next(); // Proceed to the next middleware or route handler
    } catch (error) {
        // console.error('Token verification/user fetch error in protect middleware:', error); // Optional
        res.status(401);
        return next(new Error('Not authorized, token failed or invalid'));
    }
};

// --- Middleware to Optionally Check User (Populates req.user if Authenticated, but doesn't block if not) ---
const checkUser = async (req, res, next) => {
    let token;
    if (req.cookies && req.cookies.jwt) {
        token = req.cookies.jwt;
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
        } catch (error) {
            // For optional auth, if token format is weird, just ignore it and proceed as guest
            console.log('Optional auth: Malformed token, proceeding as guest.');
            return next();
        }
    }

    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.userId).select('-password');

            if (user && user.isActive) {
                req.user = user; // Attach user object
                // If user is manufacturer, also attach manufacturerDetails
                if (user.role === 'manufacturer') {
                    const manufacturerDetails = await Manufacturer.findOne({ userAccount: user._id });
                    if (manufacturerDetails) {
                        req.user.manufacturerDetails = manufacturerDetails;
                    }
                }
            } else if (user && !user.isActive) {
                console.log('Optional auth: Token valid, but user is inactive. Proceeding as guest.');
            } else {
                console.log('Optional auth: Token valid, but user not found. Proceeding as guest.');
            }
        } catch (error) {
            // Invalid token (expired, wrong secret etc.), just ignore, req.user will remain undefined
            console.log('Optional auth: Invalid token, proceeding as guest.');
        }
    }
    next(); // Always call next, whether user is found or not
};


// --- Middleware to Authorize Based on Roles ---
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) { // Should be caught by 'protect' first if it's a protected route
            res.status(401);
            return next(new Error('Not authorized, user not logged in for role check.'));
        }
        if (!roles.includes(req.user.role)) {
            res.status(403); // Forbidden
            return next(new Error(`User role '${req.user.role}' is not authorized to access this route. Required roles: ${roles.join(', ')}`));
        }
        next();
    };
};

module.exports = { protect, authorize, checkUser }; // Export checkUser