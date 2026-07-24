import request from 'supertest';
import { app } from '../../src/app';
import { pool } from '../../src/config/database';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('Integration Tests - User API', () => {
  let isDbAvailable = false;
  let testUserId = 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d';
  const testEmail = 'integration.test@example.com';

  beforeAll(async () => {
    try {
      const conn = await pool.getConnection();
      conn.release();
      isDbAvailable = true;
      
      // Clean up previous test users if any
      await pool.execute('DELETE FROM users WHERE email = ? OR id = ?', [testEmail, testUserId]);
    } catch (error) {
      console.warn('[Integration Test] Database is not available. Skipping DB-dependent assertions.');
    }
  });

  afterAll(async () => {
    if (isDbAvailable) {
      await pool.execute('DELETE FROM users WHERE email = ? OR id = ?', [testEmail, testUserId]);
      await pool.end();
    } else {
      await pool.end();
    }
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/health');
      if (isDbAvailable) {
        expect(res.status).toBe(200);
        expect(res.body.status).toBe('UP');
        expect(res.body.database).toBe('connected');
      } else {
        expect(res.status).toBe(500);
        expect(res.body.status).toBe('DOWN');
        expect(res.body.database).toBe('error');
      }
      expect(res.body).toHaveProperty('timestamp');
    });
  });

  describe('CRUD User Lifecycle', () => {
    it('should handle the full user lifecycle (Create, Read, Update, Delete)', async () => {
      if (!isDbAvailable) {
        return;
      }

      // 1. Create User
      const createRes = await request(app)
        .post('/api/users')
        .send({
          name: 'Integration Test User',
          email: testEmail,
        });
      
      expect(createRes.status).toBe(201);
      expect(createRes.body).toHaveProperty('id');
      expect(createRes.body.name).toBe('Integration Test User');
      expect(createRes.body.email).toBe(testEmail);
      testUserId = createRes.body.id;

      // 2. Create User Duplicate (Conflict 409)
      const duplicateRes = await request(app)
        .post('/api/users')
        .send({
          name: 'Integration Test User',
          email: testEmail,
        });
      expect(duplicateRes.status).toBe(409);
      expect(duplicateRes.body.errorCode).toBe('DUPLICATE_RESOURCE');

      // 3. Get User by ID
      const getRes = await request(app).get(`/api/users/${testUserId}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.name).toBe('Integration Test User');

      // 4. Get Non-existent User (404)
      const getMissingRes = await request(app).get('/api/users/99999999-9999-9999-9999-999999999999');
      expect(getMissingRes.status).toBe(404);
      expect(getMissingRes.body.errorCode).toBe('RESOURCE_NOT_FOUND');

      // 5. Update User
      const updateRes = await request(app)
        .put(`/api/users/${testUserId}`)
        .send({
          name: 'Updated Name',
        });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.name).toBe('Updated Name');

      // 6. Delete User
      const deleteRes = await request(app).delete(`/api/users/${testUserId}`);
      expect(deleteRes.status).toBe(204);

      // 7. Verify Deleted (404)
      const getDeletedRes = await request(app).get(`/api/users/${testUserId}`);
      expect(getDeletedRes.status).toBe(404);
    });

    it('should validate inputs on user creation (400 Bad Request)', async () => {
      const res = await request(app)
        .post('/api/users')
        .send({
          name: '',
          email: 'invalid-email-format',
        });
      expect(res.status).toBe(400);
      expect(res.body.errorCode).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/users/:id/enriched with Resilience patterns', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return enriched data if mock service succeeds', async () => {
      if (!isDbAvailable) return;

      // Ensure user exists
      await pool.execute(
        'INSERT INTO users (id, name, email, registrationDate) VALUES (?, ?, ?, NOW()) ON DUPLICATE KEY UPDATE name=name',
        [testUserId, 'Integration Test User', testEmail]
      );

      const enrichmentMock = {
        recentActivity: ['login', 'logout'],
        loyaltyScore: 500,
      };
      mockedAxios.get.mockResolvedValueOnce({ data: enrichmentMock });

      const res = await request(app).get(`/api/users/${testUserId}/enriched`);
      expect(res.status).toBe(200);
      expect(res.body.enrichedDataStatus).toBe('success');
      expect(res.body.enrichedData).toEqual(enrichmentMock);
    });

    it('should degrade gracefully if mock service fails (returns 200 with unavailable status)', async () => {
      if (!isDbAvailable) return;

      // Mock downstream error
      mockedAxios.get.mockRejectedValue(new Error('Mock Service Failed'));

      const res = await request(app).get(`/api/users/${testUserId}/enriched`);
      expect(res.status).toBe(200);
      expect(res.body.enrichedDataStatus).toBe('unavailable');
      expect(res.body.enrichedData).toBeNull();
    });
  });
});
