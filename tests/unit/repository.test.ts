import { MySqlUserRepository } from '../../src/repositories/implementations/mysql.user.repository';
import { MySqlUnitOfWork } from '../../src/repositories/implementations/mysql.unit-of-work';
import { User } from '../../src/models/user.entity';

describe('MySqlUserRepository Unit Tests', () => {
  let mockConnection: any;
  let repository: MySqlUserRepository;

  const testUser: User = {
    id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    name: 'John Doe',
    email: 'john.doe@example.com',
    registrationDate: new Date('2026-07-24T12:00:00.000Z'),
  };

  beforeEach(() => {
    mockConnection = {
      execute: jest.fn(),
    };

    repository = new MySqlUserRepository(mockConnection);
  });

  describe('findById', () => {
    it('should return user when user exists', async () => {
      mockConnection.execute.mockResolvedValueOnce([
        [
          {
            id: testUser.id,
            name: testUser.name,
            email: testUser.email,
            registrationDate: testUser.registrationDate.toISOString(),
          },
        ],
        [],
      ]);

      const result = await repository.findById(testUser.id);

      expect(result).toEqual(testUser);
      expect(mockConnection.execute).toHaveBeenCalledWith(
        'SELECT id, name, email, registrationDate FROM users WHERE id = ?',
        [testUser.id]
      );
    });

    it('should return null when user does not exist', async () => {
      mockConnection.execute.mockResolvedValueOnce([[], []]);

      const result = await repository.findById(testUser.id);

      expect(result).toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('should return user when user email exists', async () => {
      mockConnection.execute.mockResolvedValueOnce([
        [
          {
            id: testUser.id,
            name: testUser.name,
            email: testUser.email,
            registrationDate: testUser.registrationDate.toISOString(),
          },
        ],
        [],
      ]);

      const result = await repository.findByEmail(testUser.email);

      expect(result).toEqual(testUser);
      expect(mockConnection.execute).toHaveBeenCalledWith(
        'SELECT id, name, email, registrationDate FROM users WHERE email = ?',
        [testUser.email]
      );
    });

    it('should return null when email does not exist', async () => {
      mockConnection.execute.mockResolvedValueOnce([[], []]);

      const result = await repository.findByEmail(testUser.email);

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should execute insert query and return user object', async () => {
      mockConnection.execute.mockResolvedValueOnce([{}, []]);

      const result = await repository.create(testUser);

      expect(result).toEqual(testUser);
      expect(mockConnection.execute).toHaveBeenCalledWith(
        'INSERT INTO users (id, name, email, registrationDate) VALUES (?, ?, ?, ?)',
        [testUser.id, testUser.name, testUser.email, testUser.registrationDate]
      );
    });
  });

  describe('update', () => {
    it('should execute update query when name is provided', async () => {
      // Mock update execute
      mockConnection.execute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);
      // Mock findById execution inside update
      mockConnection.execute.mockResolvedValueOnce([
        [
          {
            id: testUser.id,
            name: 'Updated Name',
            email: testUser.email,
            registrationDate: testUser.registrationDate.toISOString(),
          },
        ],
        [],
      ]);

      const result = await repository.update(testUser.id, { name: 'Updated Name' });

      expect(result).toEqual({ ...testUser, name: 'Updated Name' });
      expect(mockConnection.execute).toHaveBeenCalledWith(
        'UPDATE users SET name = ? WHERE id = ?',
        ['Updated Name', testUser.id]
      );
    });

    it('should return null if update affects 0 rows', async () => {
      mockConnection.execute.mockResolvedValueOnce([{ affectedRows: 0 }, []]);

      const result = await repository.update(testUser.id, { name: 'Updated Name' });

      expect(result).toBeNull();
    });

    it('should query findById without executing update if no fields are provided', async () => {
      mockConnection.execute.mockResolvedValueOnce([
        [
          {
            id: testUser.id,
            name: testUser.name,
            email: testUser.email,
            registrationDate: testUser.registrationDate.toISOString(),
          },
        ],
        [],
      ]);

      const result = await repository.update(testUser.id, {});

      expect(result).toEqual(testUser);
      expect(mockConnection.execute).toHaveBeenCalledTimes(1);
    });
  });

  describe('delete', () => {
    it('should return true if delete affectedRows > 0', async () => {
      mockConnection.execute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);

      const result = await repository.delete(testUser.id);

      expect(result).toBe(true);
      expect(mockConnection.execute).toHaveBeenCalledWith(
        'DELETE FROM users WHERE id = ?',
        [testUser.id]
      );
    });

    it('should return false if delete affectedRows is 0', async () => {
      mockConnection.execute.mockResolvedValueOnce([{ affectedRows: 0 }, []]);

      const result = await repository.delete(testUser.id);

      expect(result).toBe(false);
    });
  });
});

describe('MySqlUnitOfWork Unit Tests', () => {
  let mockPool: any;
  let mockConnection: any;
  let uow: MySqlUnitOfWork;

  beforeEach(() => {
    mockConnection = {
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn(),
    };

    mockPool = {
      getConnection: jest.fn().mockResolvedValue(mockConnection),
      execute: jest.fn(),
    };

    uow = new MySqlUnitOfWork(mockPool);
  });

  describe('transaction lifecycle', () => {
    it('should start transaction, commit, and release connection', async () => {
      await uow.startTransaction();

      expect(mockPool.getConnection).toHaveBeenCalled();
      expect(mockConnection.beginTransaction).toHaveBeenCalled();

      // Retrieve users repository inside transaction
      const usersRepo = uow.users;
      expect(usersRepo).toBeDefined();

      await uow.commit();
      expect(mockConnection.commit).toHaveBeenCalled();
      expect(mockConnection.release).toHaveBeenCalled();
    });

    it('should rollback transaction and release connection on failure', async () => {
      await uow.startTransaction();
      await uow.rollback();

      expect(mockConnection.rollback).toHaveBeenCalled();
      expect(mockConnection.release).toHaveBeenCalled();
    });

    it('should throw error if starting transaction while one is in progress', async () => {
      await uow.startTransaction();

      await expect(uow.startTransaction()).rejects.toThrow('Transaction already in progress');
    });

    it('should throw error if committing without a transaction', async () => {
      await expect(uow.commit()).rejects.toThrow('No transaction in progress');
    });

    it('should throw error if rolling back without a transaction', async () => {
      await expect(uow.rollback()).rejects.toThrow('No transaction in progress');
    });
  });
});
