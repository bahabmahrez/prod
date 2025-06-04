 const jwt = require('jsonwebtoken');
const User = require('../models/User.model');
const Manufacturer = require('../models/Manufacturer.model'); 

 const protect = async (req, res, next) => {
    let token;

     if (req.cookies && req.cookies.jwt) {
        token = req.cookies.jwt;
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
        } catch (error) {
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
            res.status(403); 
            return next(new Error('User account is inactive.'));
        }

         req.user = user;

         if (user.role === 'manufacturer') {
            const manufacturerDetails = await Manufacturer.findOne({ userAccount: user._id });
            if (manufacturerDetails) {
           
                req.user.manufacturerDetails = manufacturerDetails;
            }
 
        }

        next(); 
    } catch (error) {
 
        res.status(401);
        return next(new Error('Not authorized, token failed or invalid'));
    }
};

 const checkUser = async (req, res, next) => {
    let token;
    if (req.cookies && req.cookies.jwt) {
        token = req.cookies.jwt;
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
        } catch (error) {
             console.log('Optional auth: Malformed token, proceeding as guest.');
            return next();
        }
    }

    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.userId).select('-password');

            if (user && user.isActive) {
                req.user = user;  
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
             console.log('Optional auth: Invalid token, proceeding as guest.');
        }
    }
    next();  
};


 const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) { 
            res.status(401);
            return next(new Error('Not authorized, user not logged in for role check.'));
        }
        if (!roles.includes(req.user.role)) {
            res.status(403);  
            return next(new Error(`User role '${req.user.role}' is not authorized to access this route. Required roles: ${roles.join(', ')}`));
        }
        next();
    };
};

module.exports = { protect, authorize, checkUser };  