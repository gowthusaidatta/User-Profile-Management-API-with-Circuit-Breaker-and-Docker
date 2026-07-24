import { Request, Response, NextFunction } from 'express';
export declare class AppError extends Error {
    statusCode: number;
    errorCode: string;
    details: any[];
    constructor(statusCode: number, errorCode: string, message: string, details?: any[]);
}
export declare class NotFoundError extends AppError {
    constructor(message: string);
}
export declare class ConflictError extends AppError {
    constructor(message: string);
}
export declare class ValidationError extends AppError {
    constructor(message: string, details?: any[]);
}
export declare const errorHandler: (err: any, req: Request, res: Response, next: NextFunction) => void;
