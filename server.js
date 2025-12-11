const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Enable better stack traces for promises
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Enable better stack traces for synchronous errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Load env vars
console.log('Loading environment variables...');
try {
  const result = dotenv.config({ path: '.env' });
  if (result.error) {
    console.error('Error loading .env file:', result.error);
    throw result.error;
  }
  console.log('Environment variables loaded successfully');
  console.log('MONGO_URI:', process.env.MONGO_URI ? '*** set ***' : 'Not set!');
  console.log('NODE_ENV:', process.env.NODE_ENV || 'development');
} catch (error) {
  console.error('Failed to load .env file:', error);
  process.exit(1);
}

// Import routes
const authRoutes = require('./routes/auth');
const jobRoutes = require('./routes/jobRoutes');
const jobseekerRoutes = require('./routes/jobseekerRoutes');
const recruiterRoutes = require('./routes/recruiterRoutes');

// Initialize express
const app = express();

// Enable CORS
app.use((req, res, next) => {
  // Allow all origins in development
  const allowedOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
  const origin = req.headers.origin;
  
  if (allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  }
  
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    console.log('Handling OPTIONS preflight for:', req.originalUrl);
    return res.status(200).end();
  }
  
  next();
});

// Log all incoming requests
app.use((req, res, next) => {
  console.log(`\n=== Incoming ${req.method} ${req.originalUrl} ===`);
  console.log('Headers:', JSON.stringify(req.headers, null, 2));
  console.log('Query:', JSON.stringify(req.query, null, 2));
  console.log('Body:', JSON.stringify(req.body, null, 2));
  
  // Log response finish
  const originalSend = res.send;
  res.send = function(body) {
    console.log('Response:', {
      statusCode: res.statusCode,
      body: typeof body === 'string' ? body : JSON.stringify(body, null, 2)
    });
    return originalSend.call(this, body);
  };
  
  next();
});

// Body parser middleware with better error handling
app.use(express.json({
  verify: (req, res, buf) => {
    try {
      if (buf && buf.length) {
        JSON.parse(buf.toString());
      }
    } catch (e) {
      console.error('JSON Parse Error:', e);
      throw new Error('Invalid JSON payload');
    }
  },
  strict: true
}));

// Connect to MongoDB with detailed logging
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/jobportal', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
    });
    
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    console.log(`Database Name: ${conn.connection.name}`);
    console.log(`MongoDB Version: ${conn.connection.version}`);
    
    // Log connection events
    mongoose.connection.on('connected', () => {
      console.log('Mongoose connected to DB');
    });
    
    mongoose.connection.on('error', (err) => {
      console.error('Mongoose connection error:', err);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.log('Mongoose disconnected');
    });
    
  } catch (err) {
    console.error('MongoDB connection error:', err);
    console.error('Connection URI:', process.env.MONGO_URI || 'mongodb://localhost:27017/jobportal');
    console.error('Please make sure:');
    console.error('1. MongoDB is running');
    console.error('2. The connection string is correct');
    console.error('3. The database name is correct');
    process.exit(1);
  }
};

// Call the async function to connect
connectDB();

// Simple test endpoint
app.get('/api/test', (req, res) => {
  console.log('Test endpoint hit!');
  res.json({
    success: true,
    message: 'Test endpoint is working!',
    database: {
      connected: mongoose.connection.readyState === 1,
      name: mongoose.connection.name || 'Not connected'
    },
    timestamp: new Date().toISOString()
  });
});

// Test route to verify server is running
app.get('/api/health', (req, res) => {
  try {
    // Check database connection
    const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    
    res.json({
      success: true,
      status: 'ok',
      message: 'Server is running',
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus,
        name: mongoose.connection.name || 'not connected'
      },
      environment: process.env.NODE_ENV || 'development',
      nodeVersion: process.version
    });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during health check',
      error: error.message
    });
  }
});

// Routes
console.log('\n===== Registering Routes =====');
console.log('Auth Routes: /api/auth');
app.use('/api/auth', authRoutes);

console.log('Job Routes: /api/jobs');
app.use('/api/jobs', jobRoutes);

console.log('Jobseeker Routes: /api/jobseeker');
app.use('/api/jobseeker', jobseekerRoutes);

console.log('Recruiter Routes: /api/recruiter');
app.use('/api/recruiter', recruiterRoutes);
console.log('==============================\n');

// Simple route logging
console.log('\nRegistered Routes:');
app._router.stack.forEach(middleware => {
  if (middleware.route) {
    const methods = Object.keys(middleware.route.methods).join(',').toUpperCase();
    console.log(`${methods.padEnd(6)} ${middleware.route.path}`);
  } else if (middleware.name === 'router') {
    // For router middleware, just log the base path
    const path = middleware.req?.originalUrl || '';
    console.log(`ROUTER  ${path}/*`);
  }
});
console.log('');

// 404 Handler
app.use((req, res, next) => {
  console.error(`404 - ${req.method} ${req.originalUrl} - Not Found`);
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl,
    method: req.method
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Error Stack:', err.stack);
  console.error('Error Details:', {
    url: req.originalUrl,
    method: req.method,
    body: req.body,
    params: req.params,
    query: req.query,
    headers: req.headers
  });
  console.error('Error Details:', {
    message: err.message,
    path: req.path,
    method: req.method,
    headers: req.headers,
    body: req.body
  });
  
  // If headers are already sent, delegate to the default Express error handler
  if (res.headersSent) {
    return next(err);
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation Error',
      errors: Object.values(err.errors).map(e => e.message)
    });
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ message: 'Invalid token' });
  }

  // Handle other errors
  res.status(err.status || 500).json({ 
    message: err.message || 'Something went wrong!',
    ...(process.env.NODE_ENV === 'development' && { error: err.message, stack: err.stack })
  });
});

// Handle 404 - Route not found
app.use((req, res, next) => {
  console.log('404 - Route not found:', {
    url: req.originalUrl,
    method: req.method,
    headers: req.headers,
    body: req.body
  });
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(
  PORT,
  console.log(`Server running on port ${PORT}`)
);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.error(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});

module.exports = app;