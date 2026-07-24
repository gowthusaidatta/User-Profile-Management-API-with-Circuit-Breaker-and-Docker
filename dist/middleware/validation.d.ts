import { Request, Response, NextFunction } from 'express';
import { Schema } from 'zod';
export declare const validateBody: (schema: Schema) => (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const validateParams: (schema: Schema) => (req: Request, res: Response, next: NextFunction) => Promise<void>;
