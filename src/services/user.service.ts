import { IUnitOfWork } from '../repositories/interfaces/unit-of-work.interface';
import { User } from '../models/user.entity';
import { CreateUserDto, UpdateUserDto } from '../dto/user.dto';
import { ConflictError, NotFoundError } from '../middleware/errors';
import { EnrichmentClient } from './enrichment.client';
import { v4 as uuidv4 } from 'uuid';

export class UserService {
  constructor(
    protected uow: IUnitOfWork,
    protected enrichmentClient: EnrichmentClient = new EnrichmentClient()
  ) {}

  async createUser(dto: CreateUserDto): Promise<User> {
    await this.uow.startTransaction();
    try {
      const existingUser = await this.uow.users.findByEmail(dto.email);
      if (existingUser) {
        throw new ConflictError(`User with email '${dto.email}' already exists.`);
      }

      const newUser: User = {
        id: uuidv4(),
        name: dto.name,
        email: dto.email,
        registrationDate: new Date(),
      };

      const created = await this.uow.users.create(newUser);
      await this.uow.commit();
      return created;
    } catch (error) {
      await this.uow.rollback();
      throw error;
    }
  }

  async getUserById(id: string): Promise<User> {
    const user = await this.uow.users.findById(id);
    if (!user) {
      throw new NotFoundError(`User with ID '${id}' was not found.`);
    }
    return user;
  }

  async getEnrichedUser(id: string): Promise<any> {
    const user = await this.getUserById(id);
    try {
      const enrichmentData = await this.enrichmentClient.fetchEnrichmentData(id);
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        registrationDate: user.registrationDate,
        enrichedDataStatus: 'success',
        enrichedData: enrichmentData,
      };
    } catch (error: any) {
      console.warn(`[UserService] Enriched details unavailable for user ${id}. Falling back. Error:`, error.message || error);
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        registrationDate: user.registrationDate,
        enrichedDataStatus: 'unavailable',
        enrichedData: null,
      };
    }
  }

  async updateUser(id: string, dto: UpdateUserDto): Promise<User> {
    await this.uow.startTransaction();
    try {
      const user = await this.uow.users.findById(id);
      if (!user) {
        throw new NotFoundError(`User with ID '${id}' was not found.`);
      }

      if (dto.email && dto.email !== user.email) {
        const existingEmail = await this.uow.users.findByEmail(dto.email);
        if (existingEmail) {
          throw new ConflictError(`User with email '${dto.email}' already exists.`);
        }
      }

      const updated = await this.uow.users.update(id, dto);
      if (!updated) {
        throw new NotFoundError(`User with ID '${id}' was not found.`);
      }

      await this.uow.commit();
      return updated;
    } catch (error) {
      await this.uow.rollback();
      throw error;
    }
  }

  async deleteUser(id: string): Promise<void> {
    await this.uow.startTransaction();
    try {
      const user = await this.uow.users.findById(id);
      if (!user) {
        throw new NotFoundError(`User with ID '${id}' was not found.`);
      }

      const deleted = await this.uow.users.delete(id);
      if (!deleted) {
        throw new NotFoundError(`User with ID '${id}' was not found.`);
      }
      await this.uow.commit();
    } catch (error) {
      await this.uow.rollback();
      throw error;
    }
  }
}
