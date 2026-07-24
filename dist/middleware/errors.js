"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = exports.ValidationError = exports.ConflictError = exports.NotFoundError = exports.AppError = void 0;
class AppError extends Error {
    statusCode;
    errorCode;
    details;
    constructor(statusCode, errorCode, message, details = []) {
        super(message);
        this.statusCode = statusCode;
        this.errorCode = errorCode;
        this.details = details;
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
exports.AppError = AppError;
class NotFoundError extends AppError {
    constructor(message) {
        super(404, 'RESOURCE_NOT_FOUND', message);
    }
}
exports.NotFoundError = NotFoundError;
class ConflictError extends AppError {
    constructor(message) {
        super(409, 'DUPLICATE_RESOURCE', message);
    }
}
exports.ConflictError = ConflictError;
class ValidationError extends AppError {
    constructor(message, details = []) {
        super(400, 'VALIDATION_ERROR', message, details);
    }
}
exports.ValidationError = ValidationError;
const errorHandler = (err, req, res, next) => {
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
exports.errorHandler = errorHandler;
