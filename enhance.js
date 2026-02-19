const sharp = require('sharp');
const path = require('path');

class PhotoEnhancer {
  constructor() {
    this.enhancementProfiles = {
      'real-estate': {
        brightness: 1.1,      // Slightly brighter
        saturation: 1.2,      // More vibrant colors
        contrast: 1.1,        // Better contrast
        sharpness: 1.5,       // Sharper details
        gamma: 1.1            // Gamma correction
      },
      'interior': {
        brightness: 1.15,
        saturation: 1.1,
        contrast: 1.2,
        sharpness: 1.3,
        gamma: 1.05
      },
      'exterior': {
        brightness: 1.05,
        saturation: 1.3,
        contrast: 1.15,
        sharpness: 1.4,
        gamma: 1.15
      }
    };
  }

  async enhance(inputPath, outputPath, profile = 'real-estate') {
    const startTime = Date.now();
    
    try {
      const settings = this.enhancementProfiles[profile] || this.enhancementProfiles['real-estate'];
      
      await sharp(inputPath)
        .gamma(settings.gamma)
        .modulate({
          brightness: settings.brightness,
          saturation: settings.saturation
        })
        .linear(settings.contrast, -(128 * settings.contrast) + 128) // Contrast adjustment
        .sharpen({
          sigma: settings.sharpness,
          m1: 1,
          m2: 2,
          x1: 2,
          y2: 10,
          y3: 20
        })
        .jpeg({ 
          quality: 92,
          progressive: true,
          mozjpeg: true
        })
        .toFile(outputPath);

      const processingTime = Date.now() - startTime;
      
      return {
        success: true,
        processingTime,
        profile,
        outputPath
      };
      
    } catch (error) {
      return {
        success: false,
        error: error.message,
        processingTime: Date.now() - startTime
      };
    }
  }

  async getImageInfo(imagePath) {
    try {
      const metadata = await sharp(imagePath).metadata();
      return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: metadata.size,
        hasAlpha: metadata.hasAlpha,
        colorspace: metadata.space
      };
    } catch (error) {
      throw new Error(`Could not read image metadata: ${error.message}`);
    }
  }

  // Generate a thumbnail for comparison
  async generateThumbnail(imagePath, thumbnailPath, width = 300) {
    try {
      await sharp(imagePath)
        .resize(width, null, {
          withoutEnlargement: true
        })
        .jpeg({ quality: 85 })
        .toFile(thumbnailPath);
      
      return { success: true, thumbnailPath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Create before/after comparison image
  async createComparison(beforePath, afterPath, outputPath) {
    try {
      const before = sharp(beforePath);
      const after = sharp(afterPath);
      
      // Get dimensions
      const beforeMeta = await before.metadata();
      const afterMeta = await after.metadata();
      
      const width = Math.max(beforeMeta.width, afterMeta.width);
      const height = Math.max(beforeMeta.height, afterMeta.height);
      
      // Resize both images to same dimensions
      const beforeResized = await before
        .resize(width, height, { fit: 'contain', background: { r: 255, g: 255, b: 255 } })
        .toBuffer();
      
      const afterResized = await after
        .resize(width, height, { fit: 'contain', background: { r: 255, g: 255, b: 255 } })
        .toBuffer();
      
      // Create side-by-side comparison
      await sharp({
        create: {
          width: width * 2 + 20, // 20px gap
          height: height + 60,   // 60px for labels
          channels: 3,
          background: { r: 255, g: 255, b: 255 }
        }
      })
      .composite([
        { input: beforeResized, left: 0, top: 30 },
        { input: afterResized, left: width + 20, top: 30 }
      ])
      .jpeg({ quality: 90 })
      .toFile(outputPath);
      
      return { success: true, outputPath };
      
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  getSupportedFormats() {
    return ['jpeg', 'jpg', 'png', 'webp', 'tiff', 'bmp'];
  }
}

module.exports = PhotoEnhancer;