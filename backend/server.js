const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

if (require.main === module) {
  dotenv.config();
}

const app = express();
const PORT = process.env.PORT || 5000;
const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';

// Cached connection helper for serverless runtimes (e.g. Vercel Functions)
let dbPromise = null;
const ensureDB = async () => {
  if (mongoose.connection.readyState === 1) return;
  if (!dbPromise) {
    dbPromise = connectDB().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  await dbPromise;
};

// Middleware
app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// Health check route (before DB middleware so liveness checks always respond fast)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'ClientFlow API',
    dbReady: mongoose.connection.readyState === 1,
    configured: Boolean(process.env.MONGO_URI && process.env.JWT_SECRET?.length >= 32),
  });
});

// Ensure MongoDB connection for all other API routes on serverless cold starts
app.use('/api', async (req, res, next) => {
  try {
    await ensureDB();
    next();
  } catch {
    res.status(503).json({ message: 'Database unavailable. Check server configuration.' });
  }
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/teams', require('./routes/teams'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/dashboard', require('./routes/dashboard'));

const path = require('path');

// Optionally serve the production SPA from the API origin
if (process.env.SERVE_UI === 'true') {
  const uiDir = path.join(__dirname, '../frontend/dist');
  app.use(express.static(uiDir));
  app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
    res.sendFile(path.join(uiDir, 'index.html'));
  });
}

// Handle 404
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  if (err.name === 'CastError') {
    return res.status(404).json({ message: 'Resource not found' });
  }
  if (err.code === 11000) {
    return res.status(400).json({ message: 'Duplicate record already exists' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  }
  console.error(err);
  res.status(err.statusCode || 500).json({ message: err.statusCode && err.statusCode < 500 ? err.message : 'Server error' });
});

if (require.main === module) {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`ClientFlow server running on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error(`Startup failed: ${err.message}`);
      process.exitCode = 1;
    });
}

module.exports = app;
