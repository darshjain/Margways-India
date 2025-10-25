import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

// Import utilities
import { logger, logApiRequest } from './utils/logger';
import {
    errorHandler,
    notFoundHandler,
    rateLimitHandler,
    gracefulShutdown
} from './utils/errorHandler';

// Import routes
import roadRoutes from './routes/roads';
import contractorRoutes from './routes/contractors';
import projectRoutes from './routes/projects';
import userRoutes from './routes/users';
import reviewRoutes from './routes/reviews';
import externalDataRoutes from './routes/external-data';
import analyticsRoutes from './routes/analytics';
import searchRoutes from './routes/search';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize logger
logger.info('Starting Margways India Backend Server', {
    environment: process.env.NODE_ENV,
    port: PORT,
    timestamp: new Date().toISOString()
});

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
}));

// Rate limiting with custom handler
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    handler: rateLimitHandler,
    standardHeaders: true,
    legacyHeaders: false,
});

app.use(limiter);

// CORS configuration
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// API request logging middleware
app.use(logApiRequest);

// MongoDB connection with enhanced error handling
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/margways-india';

mongoose.connect(MONGODB_URI)
    .then(() => {
        logger.info('Successfully connected to MongoDB', {
            uri: MONGODB_URI.replace(/\/\/.*@/, '//***:***@'), // Hide credentials in logs
            timestamp: new Date().toISOString()
        });
    })
    .catch((error) => {
        logger.error('MongoDB connection failed', {
            error: error.message,
            stack: error.stack,
            timestamp: new Date().toISOString()
        });
        process.exit(1);
    });

// MongoDB connection event handlers
mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected', {
        timestamp: new Date().toISOString()
    });
});

mongoose.connection.on('reconnected', () => {
    logger.info('MongoDB reconnected', {
        timestamp: new Date().toISOString()
    });
});

// Routes with error handling
app.use('/api/roads', roadRoutes);
app.use('/api/contractors', contractorRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/external-data', externalDataRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/search', searchRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    const healthCheck = {
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV,
        version: process.env.npm_package_version || '1.0.0',
        database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
        memory: {
            used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
            total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB'
        }
    };

    logger.info('Health check requested', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString()
    });

    res.json(healthCheck);
});

// 404 handler
app.use(notFoundHandler);

// Global error handling middleware
app.use(errorHandler);

// Start server
const server = app.listen(PORT, () => {
    logger.info(`Server running successfully`, {
        port: PORT,
        environment: process.env.NODE_ENV,
        timestamp: new Date().toISOString()
    });
});

// Graceful shutdown handlers
process.on('SIGTERM', gracefulShutdown(server));
process.on('SIGINT', gracefulShutdown(server));

// Handle uncaught exceptions and unhandled rejections
process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception - Server will shutdown', {
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString()
    });

    gracefulShutdown(server)('SIGTERM');
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection - Server will shutdown', {
        reason: reason?.toString(),
        promise: promise.toString(),
        timestamp: new Date().toISOString()
    });

    gracefulShutdown(server)('SIGTERM');
});

export default app;
