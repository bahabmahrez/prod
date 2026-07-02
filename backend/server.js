 const dotenv = require('dotenv');
dotenv.config();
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
const productReviewRouter = require('./routes/productReview.routes');  
const directReviewRouter = require('./routes/directReview.routes');   
const path = require('path');  
const { notFound, errorHandler } = require('./middleware/error.middleware'); 
 

 connectDB();  

 
const app = express();

 const PORT = process.env.PORT || 5001;

 const allowedOrigins = [
    process.env.FRONTEND_URL_WEB || 'http://localhost:4200',  
 
];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
    },  
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser()); 
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); 
 
app.get('/', (req, res) => {
    res.send('ProductWise Backend API is running!');
});

 app.use('/api/auth', authRoutes); 
app.use('/api/categories', categoryRoutes); 
app.use('/api/products', productRoutes);
app.use('/api/products', productRoutes); 
app.use('/api/reviews', directReviewRouter);
app.use('/api/manufacturers', manufacturerRoutes); 
app.use('/api/admin', adminRoutes);
app.use('/api/chatbot', chatbotRoutes); 
app.use('/api/users', userRoutes);               
app.use(notFound);     
app.use(errorHandler);
 const server = app.listen(PORT,'0.0.0.0', () => {  
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

 process.on('unhandledRejection', (err, promise) => {
    console.error(`Error: ${err.message}`);
    
});
