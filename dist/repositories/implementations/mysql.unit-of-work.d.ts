import { IUnitOfWork } from '../interfaces/unit-of-work.interface';
import { IUserRepository } from '../interfaces/user.repository.interface';
import mysql from 'mysql2/promise';
export declare class MySqlUnitOfWork implements IUnitOfWork {
    private pool;
    private connection;
    private _users;
    constructor(pool: mysql.Pool);
    get users(): IUserRepository;
    startTransaction(): Promise<void>;
    commit(): Promise<void>;
    rollback(): Promise<void>;
    release(): Promise<void>;
}
