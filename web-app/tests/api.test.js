const request = require('supertest');
const app = require('../server'); // Убедись, что server.js экспортирует app

describe('API Test', () => {
  it('GET /items should return 200', async () => {
    const res = await request(app).get('/items');
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBeTruthy();
  });

  it('POST /items without amount should return 400', async () => {
    const res = await request(app).post('/items').send({ transaction_type: 'TRANSFER' });
    expect(res.statusCode).toEqual(400);
  });
});