import { IUnitOfWork } from '../repositories/interfaces/unit-of-work.interface';
import { User } from '../models/user.entity';
import { CreateUserDto, UpdateUserDto } from '../dto/user.dto';
import { EnrichmentClient } from './enrichment.client';
export declare class UserService {
    protected uow: IUnitOfWork;
    protected enrichmentClient: EnrichmentClient;
    constructor(uow: IUnitOfWork, enrichmentClient?: EnrichmentClient);
    createUser(dto: CreateUserDto): Promise<User>;
    getUserById(id: string): Promise<User>;
    getEnrichedUser(id: string): Promise<any>;
    updateUser(id: string, dto: UpdateUserDto): Promise<User>;
    deleteUser(id: string): Promise<void>;
}
