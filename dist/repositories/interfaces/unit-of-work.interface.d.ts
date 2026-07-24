import { IUserRepository } from './user.repository.interface';
export interface IUnitOfWork {
    startTransaction(): Promise<void>;
    commit(): Promise<void>;
    rollback(): Promise<void>;
    release(): Promise<void>;
    users: IUserRepository;
}
