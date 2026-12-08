require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');

// Register the event listener once at server start
require('./listeners/notificationListener');

const app = express();

// CORS: allow the configured frontend origin(s); allow all if CLIENT_URL is not set (development)
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    exposedHeaders: ['X-Cache'], // lets the browser read the cache header
  })
);

// Order matters: requestLogger -> express.json() -> routers -> 404 -> error handler
app.use(requestLogger);
app.use(express.json());

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set. Copy .env.example to .env and configure it.');
  }
  await connectDB();
  app.listen(PORT, () => console.log(`SwiftParcel API running on http://localhost:${PORT}/api/v1`));
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
