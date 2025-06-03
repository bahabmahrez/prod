// server.js
const dotenv = require('dotenv');
dotenv.config();
// 1. Import necessary modules
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db'); 
const authRoutes = require('./routes/auth.routes');
const categoryRoutes = require('./routes/category.routes'); 
const productRoutes = require('./routes/product.routes');
const manufacturerRoutes = require('./routes/manufacturer.routes'); 
const adminRoutes = require('./routes/admin.routes'); 
const chatbotRoutes = require('./routes/chatbot.routes');  
const userRoutes = require('./routes/user.routes');     
const productReviewRouter = require('./routes/productReview.routes'); // Or your original review.routes.js
const directReviewRouter = require('./routes/directReview.routes');   
const path = require('path');  
const { notFound, errorHandler } = require('./middleware/error.middleware'); 
// 2. Load environment variables from .env file


// 3. Call connectDB (AFTER dotenv.config() so MONGODB_URI is loaded)
connectDB(); // <--- CALL connectDB

// 4. Initialize Express app
const app = express();

// 5. Define the port
const PORT = process.env.PORT || 5001;

// 6. Basic Middleware
const allowedOrigins = [
    process.env.FRONTEND_URL_WEB || 'http://localhost:4200', // For your web app
    process.env.FRONTEND_URL_MOBILE_DEV || 'http://localhost:8100', // For Ionic dev server
    // Add your actual deployed mobile app origin if it's different (e.g., capacitor://localhost)
    // or if you use a custom scheme for the deployed app
];

app.use(cors({
    origin: true, //function (origin, callback) {
    //     // Allow requests with no origin (like mobile apps, curl requests)
    //     if (!origin) return callback(null, true);
    //     if (allowedOrigins.indexOf(origin) === -1) {
    //         const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
    //         return callback(new Error(msg), false);
    //     }
    //     return callback(null, true);
    // },
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser()); 
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); 
 // <--- USE for global error handling
// 7. Simple test route
app.get('/', (req, res) => {
    res.send('ProductWise Backend API is running!');
});

// TODO: Mount API routes here
app.use('/api/auth', authRoutes); 
app.use('/api/categories', categoryRoutes); 
app.use('/api/products', productRoutes);
app.use('/api/products', productRoutes); // This will internally mount productReviewRouter
app.use('/api/reviews', directReviewRouter);
app.use('/api/manufacturers', manufacturerRoutes); 
app.use('/api/admin', adminRoutes);
app.use('/api/chatbot', chatbotRoutes); 
app.use('/api/users', userRoutes);               
app.use(notFound);     // <--- USE for 404 errors
app.use(errorHandler);
// 8. Start the server
const server = app.listen(PORT,'0.0.0.0', () => { // Assign to 'server' variable for graceful shutdown
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
    console.error(`Error: ${err.message}`);
    // server.close(() => process.exit(1));
});