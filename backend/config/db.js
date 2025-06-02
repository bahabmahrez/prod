// config/db.js
const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        // Mongoose 6+ no longer requires these options by default,
        // but it's good to be aware they existed for older versions:
        // useNewUrlParser: true,
        // useUnifiedTopology: true,
        // useCreateIndex: true, // For older mongoose versions
        // useFindAndModify: false // For older mongoose versions

        const conn = await mongoose.connect(process.env.MONGODB_URI);

        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`Error connecting to MongoDB: ${error.message}`);
        process.exit(1); // Exit process with failure
    }
};

module.exports = connectDB;