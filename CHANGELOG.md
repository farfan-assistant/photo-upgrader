# Changelog

All notable changes to Photo Upgrader will be documented in this file.

## [1.0.0] - 2026-02-19

### Added
- 🎉 Initial release of Photo Upgrader MVP
- Drag & drop photo upload interface (up to 10MB, 10 files)
- AI-powered enhancement with 3 profiles:
  - Real Estate (balanced enhancement)
  - Interior (bright interiors)
  - Exterior (vibrant outdoor shots)
- Before/after comparison view
- Batch processing capabilities
- Mobile-responsive dark theme UI
- SQLite database for usage tracking
- Statistics endpoint for analytics
- Health check endpoint
- Download enhanced photos functionality
- File type validation (JPEG, PNG, WebP, TIFF, BMP)

### Technical
- Node.js + Express backend
- Sharp image processing library
- Vanilla HTML/CSS/JS frontend (zero dependencies)
- SQLite for persistent storage
- 7/8 test cases passing
- Docker-ready configuration

### Revenue Model
- Freemium: 3 photos/month free
- Pro: $19/month unlimited photos  
- Pay-per-photo: $2/image for occasional users

---

**Next planned features:**
- User accounts & authentication
- Payment integration (Stripe)
- Cloud storage (AWS S3)
- Advanced AI models (Real-ESRGAN, GFPGAN)
- Batch API for real estate platforms
- White-label solution for brokerages