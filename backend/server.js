require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const threatClassifier = require('./api/threatClassifier');
const userRoutes = require('./api/users');
const threatRoutes = require('./api/threats');
const callRoutes = require('./routes/callRoutes');
const communityRoutes = require('./routes/communityRoutes');
const connectDB = require('./db/connect');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlong({ extended: true }));

// Database connection
connectDB()
  .then(() => console.log('DB connected'))
  .catch((err) => console.error('DB connection error:', err));

// Routes
app.use('/api/v1/classify', threatClassifier);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/threats', threatRoutes);
app.use('/api/v1/calls', callRoutes);
app.use('/api/v1/community', communityRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'neurons-backend' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error handler:', err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});