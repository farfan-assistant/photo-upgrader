const request = require('supertest');
const app = require('./server');
const path = require('path');

describe('Photo Upgrader API', () => {
  test('GET /health should return status healthy', async () => {
    const response = await request(app)
      .get('/health')
      .expect(200);
    
    expect(response.body.status).toBe('healthy');
    expect(response.body.version).toBe('1.0.0');
  });

  test('GET /stats should return statistics', async () => {
    const response = await request(app)
      .get('/stats')
      .expect(200);
    
    expect(response.body).toHaveProperty('totalUploads');
    expect(response.body).toHaveProperty('dailyStats');
    expect(response.body).toHaveProperty('period');
  });

  test('POST /enhance should reject requests without files', async () => {
    const response = await request(app)
      .post('/enhance')
      .expect(400);
    
    expect(response.body.error).toBe('No files uploaded');
  });

  test('POST /enhance should reject non-image files', async () => {
    const response = await request(app)
      .post('/enhance')
      .attach('photos', Buffer.from('not an image'), 'test.txt')
      .expect(400);
    
    expect(response.body.error).toContain('Only image files are allowed');
  });
});

describe('PhotoEnhancer', () => {
  const PhotoEnhancer = require('./enhance');
  const enhancer = new PhotoEnhancer();

  test('should have supported formats', () => {
    const formats = enhancer.getSupportedFormats();
    expect(formats).toContain('jpeg');
    expect(formats).toContain('jpg');
    expect(formats).toContain('png');
  });

  test('should have enhancement profiles', () => {
    expect(enhancer.enhancementProfiles).toHaveProperty('real-estate');
    expect(enhancer.enhancementProfiles).toHaveProperty('interior');
    expect(enhancer.enhancementProfiles).toHaveProperty('exterior');
  });
});

describe('Database', () => {
  const Database = require('./database');
  const db = new Database();

  afterAll((done) => {
    db.close();
    done();
  });

  test('should get total uploads', async () => {
    const total = await db.getTotalUploads();
    expect(typeof total).toBe('number');
    expect(total).toBeGreaterThanOrEqual(0);
  });

  test('should get stats', async () => {
    const stats = await db.getStats(7);
    expect(Array.isArray(stats)).toBe(true);
  });
});