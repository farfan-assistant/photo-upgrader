# Photo Upgrader - Deployment Guide

## Quick Start
```bash
npm install
npm start
# Visit http://localhost:3000
```

## Environment Variables
```bash
PORT=3000                    # Server port (default: 3000)
NODE_ENV=production          # Environment
```

## Production Deployment

### Docker (Recommended)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN mkdir -p uploads enhanced
EXPOSE 3000
CMD ["npm", "start"]
```

### PM2
```bash
npm install -g pm2
pm2 start server.js --name photo-upgrader
pm2 startup
pm2 save
```

### Nginx Reverse Proxy
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        client_max_body_size 10M;
    }
}
```

## Database
- Uses SQLite by default (`photo-upgrader.db`)
- Automatically creates tables on first run
- For production, consider PostgreSQL for better concurrency

## File Storage
- Uploads stored in `./uploads/` (temporary)
- Enhanced images in `./enhanced/` (permanent)
- Configure cloud storage (AWS S3, etc.) for production scale

## Monitoring
- Health check: `GET /health`
- Statistics: `GET /stats`
- Logs via `console.log` (configure structured logging for production)

## Performance
- Single-threaded Node.js app
- CPU-intensive image processing
- Consider worker threads or separate service for high volume

## Security
- File type validation
- Size limits (10MB per file)
- No user authentication (add for production)
- Rate limiting recommended

## Testing
```bash
npm test           # Run test suite
npm run dev        # Development with nodemon
```

---

**Next Steps for Production:**
1. Add user accounts & billing
2. Cloud storage integration  
3. Rate limiting & authentication
4. Monitoring & logging
5. CDN for enhanced images