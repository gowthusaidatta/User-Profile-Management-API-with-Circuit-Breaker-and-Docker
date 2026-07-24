import { IUserRepository } from '../interfaces/user.repository.interface';
import { User } from '../../models/user.entity';
import mysql from 'mysql2/promise';
export declare class MySqlUserRepository implements IUserRepository {
    private client;
    constructor(client: mysql.Pool | mysql.Connection | mysql.PoolConnection);
    findById(id: string): Promise<User | null>;
    findByEmail(email: string): Promise<User | null>;
    create(user: User): Promise<User>;
    update(id: string, updates: Partial<User>): Promise<User | null>;
    delete(id: string): Promise<boolean>;
}
