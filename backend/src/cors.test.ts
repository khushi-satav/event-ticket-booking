import request from 'supertest';
import app from './app';

describe('CORS', () => {
  it('sets access-control-allow-origin for http://localhost:5173 on GET /api/health', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173'
    );
  });

  it('responds with 204 and allows authorization header on preflight OPTIONS request', async () => {
    const response = await request(app)
      .options('/api/health')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(response.status).toBe(204);
    expect(
      response.headers['access-control-allow-headers']?.toLowerCase()
    ).toContain('authorization');
  });

  it('does not set access-control-allow-origin for unknown origins', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'http://evil.example.com');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
