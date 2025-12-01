import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import courseRoutes from './routes/course.js';
import chatRoutes from './routes/chat.js';
import uploadRoutes from './routes/upload.js';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import fs from 'fs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Basic CORS setup
app.use(cors());

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from uploads directory
const uploadsPath = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
}
app.use('/uploads', express.static(uploadsPath));

// Test route
app.get('/test', (req, res) => {
    res.json({ message: 'Server is working!' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/upload', uploadRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ message: 'File is too large. Maximum size is 5MB.' });
        }
        return res.status(400).json({ message: `Upload error: ${err.message}` });
    } else if (err) {
        return res.status(500).json({ message: err.message || 'An error occurred' });
    }
    next();
});

// MongoDB Connection and Setup
const initializeDB = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect('mongodb://localhost:27017/skill_exchange');
        console.log('Connected to MongoDB');

        // Get the User model's collection
        const User = mongoose.model('User');
        const collection = User.collection;

        // Check if email index exists and create if needed
        try {
            const indexes = await collection.listIndexes().toArray();
            const emailIndexExists = indexes.some(index => 
                index.key && index.key.email === 1
            );
            
            if (!emailIndexExists) {
                await collection.createIndex(
                    { email: 1 },
                    { 
                        unique: true,
                        sparse: true,
                        background: true
                    }
                );
                console.log('Created email index');
            } else {
                console.log('Email index already exists');
            }
        } catch (error) {
            console.log('Index creation skipped:', error.message);
        }

        return true;
    } catch (error) {
        console.error('Database initialization error:', error);
        return false;
    }
};

// Start server
const startServer = async () => {
    const dbInitialized = await initializeDB();
    if (dbInitialized) {
        const PORT = process.env.PORT || 1337;
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } else {
        console.error('Failed to initialize database. Server not started.');
        process.exit(1);
    }
};

startServer();
