import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public errorCode: string,
    message: string,
    public details: any[] = []
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, 'RESOURCE_NOT_FOUND', message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, 'DUPLICATE_RESOURCE', message);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details: any[] = []) {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      errorCode: err.errorCode,
      message: err.message,
      details: err.details,
    });
    return;
  }

  // Handle MySQL duplicate key error
  if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
    res.status(409).json({
      errorCode: 'DUPLICATE_RESOURCE',
      message: 'A resource with this unique field already exists.',
      details: [],
    });
    return;
  }

  // Handle syntax/parsing errors (like malformed JSON bodies)
  if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
    res.status(400).json({
      errorCode: 'BAD_REQUEST',
      message: 'Malformed request body.',
      details: [],
    });
    return;
  }

  console.error('Unhandled internal error:', err);

  res.status(500).json({
    errorCode: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred on the server.',
    details: [],
  });
};
