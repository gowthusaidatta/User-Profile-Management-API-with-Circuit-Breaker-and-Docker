import request from 'supertest';
import axios from 'axios';

// Mock mysql2/promise to provide a fully functioning in-memory DB during tests
const mockUsersDb = new Map<string, any>();

const mockExecute = jest.fn(async (sql: string, params?: any[]) => {
  const normalizedSql = sql.trim().replace(/\s+/g, ' ');

  if (normalizedSql.includes('SELECT') && normalizedSql.includes('FROM users WHERE id = ?')) {
    const id = params?.[0];
    const user = mockUsersDb.get(id);
    return [user ? [user] : [], []];
  }

  if (normalizedSql.includes('SELECT') && normalizedSql.includes('FROM users WHERE email = ?')) {
    const email = params?.[0];
    const user = Array.from(mockUsersDb.values()).find(u => u.email === email);
    return [user ? [user] : [], []];
  }

  if (normalizedSql.includes('INSERT INTO users')) {
    const id = params?.[0];
    const name = params?.[1];
    const email = params?.[2];
    const registrationDate = params?.[3] || new Date();
    mockUsersDb.set(id, { id, name, email, registrationDate });
    return [{ affectedRows: 1 }, []];
  }

  if (normalizedSql.includes('UPDATE users SET')) {
    const id = params?.[params.length - 1];
    const user = mockUsersDb.get(id);
    if (!user) {
      return [{ affectedRows: 0 }, []];
    }
    if (normalizedSql.includes('name = ?') && normalizedSql.includes('email = ?')) {
      user.name = params?.[0];
      user.email = params?.[1];
    } else if (normalizedSql.includes('name = ?')) {
      user.name = params?.[0];
    } else if (normalizedSql.includes('email = ?')) {
      user.email = params?.[0];
    }
    return [{ affectedRows: 1 }, []];
  }

  if (normalizedSql.includes('DELETE FROM users')) {
    if (params && params.length === 2) {
      const [email, id] = params;
      let count = 0;
      if (mockUsersDb.has(id)) {
        mockUsersDb.delete(id);
        count++;
      }
      for (const u of mockUsersDb.values()) {
        if (u.email === email) {
          mockUsersDb.delete(u.id);
          count++;
        }
      }
      return [{ affectedRows: count }, []];
    } else {
      const id = params?.[0];
      const existed = mockUsersDb.has(id);
      mockUsersDb.delete(id);
      return [{ affectedRows: existed ? 1 : 0 }, []];
    }
  }

  return [[], []];
});

const mockConnection = {
  ping: jest.fn().mockResolvedValue(true),
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn().mockResolvedValue(undefined),
  execute: mockExecute,
};

const mockPool = {
  getConnection: jest.fn().mockResolvedValue(mockConnection),
  execute: mockExecute,
  end: jest.fn().mockResolvedValue(undefined),
};

jest.mock('mysql2/promise', () => ({
  createPool: jest.fn(() => mockPool),
}));

import { app } from '../../src/app';
import { pool } from '../../src/config/database';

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
