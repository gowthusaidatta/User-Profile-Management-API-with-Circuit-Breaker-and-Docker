import { UserService } from '../../src/services/user.service';
import { IUnitOfWork } from '../../src/repositories/interfaces/unit-of-work.interface';
import { IUserRepository } from '../../src/repositories/interfaces/user.repository.interface';
import { EnrichmentClient } from '../../src/services/enrichment.client';
import { ConflictError, NotFoundError } from '../../src/middleware/errors';
import { User } from '../../src/models/user.entity';

describe('UserService Unit Tests', () => {
  let userService: UserService;
  let mockUow: jest.Mocked<IUnitOfWork>;
  let mockUserRepo: jest.Mocked<IUserRepository>;
  let mockEnrichmentClient: jest.Mocked<EnrichmentClient>;

  const testUser: User = {
    id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    name: 'John Doe',
    email: 'john.doe@example.com',
    registrationDate: new Date('2026-07-24T12:00:00.000Z'),
  };

  beforeEach(() => {
    // Mock user repository
    mockUserRepo = {
      findById: jest.fn(),
      findByEmail: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<IUserRepository>;

    // Mock unit of work
    mockUow = {
      startTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      users: mockUserRepo,
    } as unknown as jest.Mocked<IUnitOfWork>;

    // Mock enrichment client
    mockEnrichmentClient = {
      fetchEnrichmentData: jest.fn(),
      getBreaker: jest.fn(),
    } as unknown as jest.Mocked<EnrichmentClient>;

    // Instantiate service under test
    userService = new UserService(mockUow, mockEnrichmentClient);
  });

  describe('createUser', () => {
    it('should create a user when details are valid and email is unique', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      mockUserRepo.create.mockResolvedValue(testUser);

      const result = await userService.createUser({
        name: 'John Doe',
        email: 'john.doe@example.com',
      });

      expect(result).toBeDefined();
      expect(result.name).toBe('John Doe');
      expect(result.email).toBe('john.doe@example.com');
      expect(mockUow.startTransaction).toHaveBeenCalled();
      expect(mockUow.commit).toHaveBeenCalled();
      expect(mockUow.rollback).not.toHaveBeenCalled();
    });

    it('should rollback transaction and throw ConflictError if email is taken', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(testUser);

      await expect(
        userService.createUser({
          name: 'John Doe',
          email: 'john.doe@example.com',
        })
      ).rejects.toThrow(ConflictError);

      expect(mockUow.startTransaction).toHaveBeenCalled();
      expect(mockUow.rollback).toHaveBeenCalled();
      expect(mockUow.commit).not.toHaveBeenCalled();
    });
  });

  describe('getUserById', () => {
    it('should return user details if user exists', async () => {
      mockUserRepo.findById.mockResolvedValue(testUser);

      const result = await userService.getUserById(testUser.id);

      expect(result).toEqual(testUser);
      expect(mockUserRepo.findById).toHaveBeenCalledWith(testUser.id);
    });

    it('should throw NotFoundError if user does not exist', async () => {
      mockUserRepo.findById.mockResolvedValue(null);

      await expect(userService.getUserById(testUser.id)).rejects.toThrow(NotFoundError);
    });
  });

  describe('updateUser', () => {
    it('should update user fields successfully', async () => {
      mockUserRepo.findById.mockResolvedValue(testUser);
      mockUserRepo.update.mockResolvedValue({
        ...testUser,
        name: 'John Changed',
      });

      const result = await userService.updateUser(testUser.id, { name: 'John Changed' });

      expect(result.name).toBe('John Changed');
      expect(mockUow.startTransaction).toHaveBeenCalled();
      expect(mockUow.commit).toHaveBeenCalled();
    });

    it('should check for email duplicates if email is being updated', async () => {
      mockUserRepo.findById.mockResolvedValue(testUser);
      mockUserRepo.findByEmail.mockResolvedValue({
        id: 'different-id',
        name: 'Another User',
        email: 'new.email@example.com',
        registrationDate: new Date(),
      });

      await expect(
        userService.updateUser(testUser.id, { email: 'new.email@example.com' })
      ).rejects.toThrow(ConflictError);

      expect(mockUow.rollback).toHaveBeenCalled();
    });
  });

  describe('deleteUser', () => {
    it('should delete user if exists', async () => {
      mockUserRepo.findById.mockResolvedValue(testUser);
      mockUserRepo.delete.mockResolvedValue(true);

      await userService.deleteUser(testUser.id);

      expect(mockUserRepo.delete).toHaveBeenCalledWith(testUser.id);
      expect(mockUow.commit).toHaveBeenCalled();
    });

    it('should throw NotFoundError if user not found for deletion', async () => {
      mockUserRepo.findById.mockResolvedValue(null);

      await expect(userService.deleteUser(testUser.id)).rejects.toThrow(NotFoundError);
      expect(mockUow.rollback).toHaveBeenCalled();
    });
  });

  describe('getEnrichedUser', () => {
    it('should return enriched user data when external client succeeds', async () => {
      mockUserRepo.findById.mockResolvedValue(testUser);
      const mockActivity = {
        recentActivity: ['login', 'view'],
        loyaltyScore: 450,
      };
      mockEnrichmentClient.fetchEnrichmentData.mockResolvedValue(mockActivity);

      const result = await userService.getEnrichedUser(testUser.id);

      expect(result.id).toBe(testUser.id);
      expect(result.enrichedDataStatus).toBe('success');
      expect(result.enrichedData).toEqual(mockActivity);
    });

    it('should fallback gracefully when external client fails (Graceful Degradation)', async () => {
      mockUserRepo.findById.mockResolvedValue(testUser);
      mockEnrichmentClient.fetchEnrichmentData.mockRejectedValue(new Error('Network failure'));

      const result = await userService.getEnrichedUser(testUser.id);

      expect(result.id).toBe(testUser.id);
      expect(result.enrichedDataStatus).toBe('unavailable');
      expect(result.enrichedData).toBeNull();
    });
  });
});
