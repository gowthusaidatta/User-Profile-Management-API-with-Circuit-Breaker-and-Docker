"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateParams = exports.validateBody = void 0;
const zod_1 = require("zod");
const errors_1 = require("./errors");
const validateBody = (schema) => {
    return async (req, res, next) => {
        try {
            req.body = await schema.parseAsync(req.body);
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const details = error.errors.map((err) => ({
                    path: err.path.join('.'),
                    message: err.message,
                }));
                next(new errors_1.ValidationError('Validation failed for the request body.', details));
            }
            else {
                next(error);
            }
        }
    };
};
exports.validateBody = validateBody;
const validateParams = (schema) => {
    return async (req, res, next) => {
        try {
            req.params = await schema.parseAsync(req.params);
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const details = error.errors.map((err) => ({
                    path: err.path.join('.'),
                    message: err.message,
                }));
                next(new errors_1.ValidationError('Validation failed for the request parameters.', details));
            }
            else {
                next(error);
            }
        }
    };
};
exports.validateParams = validateParams;
