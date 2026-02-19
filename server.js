const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const Database = require('./database');
const PhotoEnhancer = require('./enhance');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3000;

// Initialize database and enhancer
const db = new Database();
const enhancer = new PhotoEnhancer();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|tiff|bmp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Upload and enhance photos
app.post('/enhance', upload.array('photos', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const profile = req.body.profile || 'real-estate';
    const results = [];

    for (const file of req.files) {
      const startTime = Date.now();
      const enhancedFilename = `enhanced-${Date.now()}-${Math.round(Math.random() * 1E9)}.jpg`;
      const enhancedPath = path.join(__dirname, 'enhanced', enhancedFilename);

      // Enhance the image
      const result = await enhancer.enhance(file.path, enhancedPath, profile);
      
      if (result.success) {
        // Get file info
        const stats = await fs.stat(file.path);
        const enhancedStats = await fs.stat(enhancedPath);
        const imageInfo = await enhancer.getImageInfo(file.path);

        // Log to database
        const userIp = req.ip || req.connection.remoteAddress || 'unknown';
        await db.logEnhancement(
          file.originalname,
          enhancedFilename,
          stats.size,
          result.processingTime,
          userIp
        );

        results.push({
          original: {
            filename: file.originalname,
            path: `/uploads/${file.filename}`,
            size: stats.size,
            ...imageInfo
          },
          enhanced: {
            filename: enhancedFilename,
            path: `/enhanced/${enhancedFilename}`,
            size: enhancedStats.size
          },
          processingTime: result.processingTime,
          profile: result.profile
        });

        // Clean up original file after processing
        setTimeout(async () => {
          try {
            await fs.unlink(file.path);
          } catch (err) {
            console.error('Error cleaning up upload:', err);
          }
        }, 60000); // Keep for 1 minute for comparison

      } else {
        results.push({
          filename: file.originalname,
          error: result.error
        });
      }
    }

    res.json({
      success: true,
      results,
      processed: results.filter(r => !r.error).length,
      errors: results.filter(r => r.error).length
    });

  } catch (error) {
    console.error('Enhancement error:', error);
    res.status(500).json({ error: 'Processing failed' });
  }
});

// Serve enhanced images
app.use('/enhanced', express.static(path.join(__dirname, 'enhanced')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Get usage statistics
app.get('/stats', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const stats = await db.getStats(days);
    const totalUploads = await db.getTotalUploads();
    
    res.json({
      totalUploads,
      dailyStats: stats,
      period: `${days} days`
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Could not fetch statistics' });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }
  }
  
  console.error('Unhandled error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(port, () => {
  console.log(`🏠 Photo Upgrader running on http://localhost:${port}`);
  console.log(`📊 Stats available at http://localhost:${port}/stats`);
  console.log(`🚀 Ready to enhance real estate photos!`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Shutting down gracefully...');
  db.close();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('Shutting down gracefully...');
  db.close();
  process.exit(0);
});

module.exports = app;