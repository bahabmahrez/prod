const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User.model');

dotenv.config();

const getArgValue = (name) => {
    const prefix = `--${name}=`;
    const match = process.argv.find((arg) => arg.startsWith(prefix));
    return match ? match.slice(prefix.length) : undefined;
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectWithRetry = async () => {
    const uri = process.env.MONGODB_URI;
    const maxAttempts = Number(process.env.MONGO_CONNECT_RETRIES || 30);

    if (!uri) {
        throw new Error('MONGODB_URI is required to create the admin account.');
    }

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
            await mongoose.connect(uri);
            return;
        } catch (error) {
            if (attempt === maxAttempts) {
                throw error;
            }
            console.log(`MongoDB not ready (${attempt}/${maxAttempts}); retrying...`);
            await wait(1000);
        }
    }
};

const createAdmin = async () => {
    const username = (getArgValue('username') || process.env.ADMIN_USERNAME || 'admin').toLowerCase();
    const email = (getArgValue('email') || process.env.ADMIN_EMAIL || 'admin@productwise.dev').toLowerCase();
    const password = getArgValue('password') || process.env.ADMIN_PASSWORD || 'change-me-admin';
    const firstName = getArgValue('firstName') || process.env.ADMIN_FIRST_NAME || 'ProductWise';
    const lastName = getArgValue('lastName') || process.env.ADMIN_LAST_NAME || 'Admin';

    if (password.length < 6) {
        throw new Error('Admin password must be at least 6 characters long.');
    }

    await connectWithRetry();

    const existingAdmin = await User.findOne({
        $or: [{ username }, { email }],
        role: 'admin',
    });

    if (existingAdmin) {
        console.log(`Admin account already exists: ${existingAdmin.username}`);
        return;
    }

    const conflictingUser = await User.findOne({
        $or: [{ username }, { email }],
    });

    if (conflictingUser) {
        throw new Error(`Cannot create admin: username/email belongs to role '${conflictingUser.role}'.`);
    }

    await User.create({
        firstName,
        lastName,
        username,
        email,
        password,
        role: 'admin',
        isActive: true,
    });

    console.log('Admin account created.');
    console.log(`Username: ${username}`);
    console.log(`Email: ${email}`);
};

createAdmin()
    .catch((error) => {
        console.error(`Admin creation failed: ${error.message}`);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
