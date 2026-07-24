import { IUnitOfWork } from '../interfaces/unit-of-work.interface';
import { IUserRepository } from '../interfaces/user.repository.interface';
import { MySqlUserRepository } from './mysql.user.repository';
import mysql from 'mysql2/promise';

export class MySqlUnitOfWork implements IUnitOfWork {
  private connection: mysql.PoolConnection | null = null;
  private _users: IUserRepository | null = null;

  constructor(private pool: mysql.Pool) {}

  get users(): IUserRepository {
    if (this.connection) {
      if (!this._users) {
        this._users = new MySqlUserRepository(this.connection);
      }
      return this._users;
    }
    return new MySqlUserRepository(this.pool);
  }

  async startTransaction(): Promise<void> {
    if (this.connection) {
      throw new Error('Transaction already in progress');
    }
    this.connection = await this.pool.getConnection();
    await this.connection.beginTransaction();
    this._users = new MySqlUserRepository(this.connection);
  }

  async commit(): Promise<void> {
    if (!this.connection) {
      throw new Error('No transaction in progress');
    }
    try {
      await this.connection.commit();
    } finally {
      await this.release();
    }
  }

  async rollback(): Promise<void> {
    if (!this.connection) {
      throw new Error('No transaction in progress');
    }
    try {
      await this.connection.rollback();
    } finally {
      await this.release();
    }
  }

  async release(): Promise<void> {
    if (this.connection) {
      this.connection.release();
      this.connection = null;
      this._users = null;
    }
  }
}
