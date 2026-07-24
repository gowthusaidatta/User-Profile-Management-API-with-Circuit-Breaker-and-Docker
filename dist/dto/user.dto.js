"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserIdParamSchema = exports.UpdateUserSchema = exports.CreateUserSchema = void 0;
const zod_1 = require("zod");
exports.CreateUserSchema = zod_1.z.object({
    name: zod_1.z.string({
        required_error: 'Name is required',
    }).trim().min(1, 'Name cannot be empty'),
    email: zod_1.z.string({
        required_error: 'Email is required',
    }).trim().email('Invalid email format'),
});
exports.UpdateUserSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Name cannot be empty').optional(),
    email: zod_1.z.string().trim().email('Invalid email format').optional(),
}).refine((data) => data.name !== undefined || data.email !== undefined, {
    message: 'At least one field (name or email) must be provided for update',
});
exports.UserIdParamSchema = zod_1.z.object({
    id: zod_1.z.string().uuid('Invalid user ID format. Must be a valid UUID.'),
});
