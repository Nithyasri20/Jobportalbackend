// server/index.js
const express = require("express");
const cors = require("cors");
const mongoose = require('mongoose');
const app = express();
require("dotenv").config();
const connectDB = require("./config/db");

// Enable CORS for all routes
app.use(cors({
  origin: 'http://localhost:5173', // Allow only your frontend URL
  credentials: true, // Allow cookies to be sent with requests
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// JSON body parser with better error handling
app.use(express.json({
  verify: (req, res, buf) => {
    try {
      // Skip if no body
      if (buf && buf.length > 0) {
        const str = buf.toString();
        // Only try to parse if there's actual content
        if (str.trim().length > 0) {
          JSON.parse(str);
        }
      }
    } catch (e) {
      console.error('JSON parse error:', e);
      // Create a custom error that our error handler will catch
      const err = new Error('Invalid JSON payload');
      err.status = 400;
      throw err;
    }
  },
  strict: false // Allow empty bodies
}));

// Routes
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

const jobRoutes = require("./routes/jobRoutes");
app.use("/api/jobs", jobRoutes);

const jobseekerRoutes = require("./routes/jobseekerRoutes");
app.use("/api/jobseeker", jobseekerRoutes);

// Updated this line to use applicationRoutes instead of application
const applicationRoutes = require("./routes/application");
const recruiterRoutes = require("./routes/recruiterRoutes");

app.use("/api/applications", applicationRoutes);
app.use("/api/recruiter", recruiterRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error stack:', err.stack);
  
  // Handle JSON parsing errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }

  // Handle other errors
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Something went wrong!',
    ...(process.env.NODE_ENV === 'development' && { 
      error: err.message,
      stack: err.stack 
    })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Wrap the server startup in a try-catch to catch any initialization errors
const startServer = async () => {
  try {
    // Connect to database
    await connectDB();
    
    // Force port to 5000 to avoid any environment variable issues
    const PORT = 5000;
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server started on port ${PORT}`);
      // Check if mongoose is connected
      if (mongoose && mongoose.connection) {
        console.log(`MongoDB connected: ${mongoose.connection.readyState === 1 ? '✅' : '❌'}`);
      } else {
        console.log('Mongoose connection not available');
      }
    });

    // Handle server errors
    server.on('error', (error) => {
      console.error('Server error:', error);
      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use`);
      }
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
startServer();