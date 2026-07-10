import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/database.js';
import { initializeTransporter } from './config/email.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import studentRoutes from './routes/student.js';
import adminRoutes from './routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();

// Middleware
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
  : [];
const isDevelopment = process.env.NODE_ENV === 'development';

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      const isLocalhostOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
      if (
        allowedOrigins.length === 0 ||
        allowedOrigins.includes(origin) ||
        (isDevelopment && isLocalhostOrigin)
      ) {
        return callback(null, true);
      }

      return callback(new Error(`CORS policy does not allow access from ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Serve uploads folder
app.use('/uploads', express.static('uploads'));

// Connect to MongoDB
connectDB();

// Initialize Email Service
try {
  await initializeTransporter();
} catch (error) {
  console.error('Failed to initialize email service:', error.message);
  console.warn('Email service disabled - OTP login will not work');
}

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/admin', adminRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running', timestamp: new Date() });
});

// Serve frontend build in production or when available
const clientBuildPath = path.join(__dirname, '..', 'client', 'dist');
app.use('/assets', (req, res, next) => {
  console.log(`[STATIC ASSET] ${req.method} ${req.originalUrl}`);
  next();
});
app.use('/assets', express.static(path.join(clientBuildPath, 'assets'), { fallthrough: false }));
app.use(express.static(clientBuildPath, { fallthrough: true }));

// Serve frontend for all non-API routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'Route not found' });
  }
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.sendFile(path.resolve(clientBuildPath, 'index.html'), (err) => {
    if (err) {
      console.error('[SPA FALLBACK] sendFile error:', err);
      next(err);
    }
  });
});

// Global error logger for any uncaught server errors
app.use((err, req, res, next) => {
  console.error('[GLOBAL ERROR]', req.method, req.originalUrl, err);
  next(err);
});

// Error handling middleware
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
