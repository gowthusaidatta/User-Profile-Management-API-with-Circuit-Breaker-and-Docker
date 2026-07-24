import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/user.service';
export declare class UserController {
    protected userService: UserService;
    constructor(userService: UserService);
    createUser: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getUser: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    getEnrichedUser: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    updateUser: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    deleteUser: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
