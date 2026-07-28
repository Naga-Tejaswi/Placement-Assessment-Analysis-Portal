import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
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
dotenv.config({ path: path.join(__dirname, '.env') });

const normalizeEmailConfig = () => {
  if (process.env.EMAIL_USER) {
    process.env.EMAIL_USER = process.env.EMAIL_USER.trim();
  }

  if (process.env.EMAIL_PASSWORD) {
    process.env.EMAIL_PASSWORD = process.env.EMAIL_PASSWORD.replace(/\s+/g, '');
  }

  if (process.env.EMAIL_SERVICE) {
    process.env.EMAIL_SERVICE = process.env.EMAIL_SERVICE.trim().toLowerCase();
  }
};

normalizeEmailConfig();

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

// Serve frontend build in production or when available
const clientBuildPath = path.join(__dirname, '..', 'client', 'dist');
const clientAssetsPath = path.join(clientBuildPath, 'assets');

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running', timestamp: new Date() });
});

const getClientBuildInfo = () => {
  const indexPath = path.join(clientBuildPath, 'index.html');
  if (!fs.existsSync(indexPath)) {
    return null;
  }

  const html = fs.readFileSync(indexPath, 'utf8');
  const jsMatch = html.match(/src="\/assets\/(index-[^"\s]+\.js)"/);
  const cssMatch = html.match(/href="\/assets\/(index-[^"\s]+\.css)"/);

  return {
    indexFile: 'index.html',
    jsFile: jsMatch?.[1] || null,
    cssFile: cssMatch?.[1] || null,
    indexModifiedAt: fs.statSync(indexPath).mtime.toISOString(),
    buildPath: clientBuildPath,
  };
};

app.get('/api/version', (req, res) => {
  const info = getClientBuildInfo();
  if (!info) {
    return res.status(404).json({ success: false, message: 'Client build not found' });
  }

  res.json({
    success: true,
    serverTime: new Date().toISOString(),
    clientBuild: info,
  });
});

const findLatestAsset = (extension) => {
  try {
    const files = fs.readdirSync(clientAssetsPath);
    const matching = files
      .filter((file) => file.startsWith('index-') && file.endsWith(extension))
      .sort();
    return matching.length > 0 ? matching[matching.length - 1] : null;
  } catch (error) {
    console.error('[ASSET FALLBACK] Failed to read assets directory:', error.message);
    return null;
  }
};

app.get('/assets/:assetName', (req, res, next) => {
  const { assetName } = req.params;
  const requestedFile = assetName;
  const filePath = path.join(clientAssetsPath, requestedFile);

  if (fs.existsSync(filePath)) {
    return res.sendFile(filePath);
  }

  if (/^index-.*\.js$/.test(requestedFile)) {
    const fallbackFile = findLatestAsset('.js');
    if (fallbackFile) {
      console.warn(`[ASSET FALLBACK] Redirecting missing ${requestedFile} to ${fallbackFile}`);
      return res.sendFile(path.join(clientAssetsPath, fallbackFile));
    }
  }

  if (/^index-.*\.css$/.test(requestedFile)) {
    const fallbackFile = findLatestAsset('.css');
    if (fallbackFile) {
      console.warn(`[ASSET FALLBACK] Redirecting missing ${requestedFile} to ${fallbackFile}`);
      return res.sendFile(path.join(clientAssetsPath, fallbackFile));
    }
  }

  return res.status(404).send('Asset not found');
});

app.use('/assets', (req, res, next) => {
  console.log(`[STATIC ASSET] ${req.method} ${req.originalUrl}`);
  next();
});
app.use(
  '/assets',
  express.static(path.join(clientBuildPath, 'assets'), {
    fallthrough: false,
    setHeaders: (res, filePath) => {
      // Cache hashed static assets forever
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    },
  })
);
app.use(
  express.static(clientBuildPath, {
    fallthrough: true,
    setHeaders: (res, filePath) => {
      if (path.basename(filePath) === 'index.html') {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      }
    },
  })
);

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
