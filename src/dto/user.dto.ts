import { z } from 'zod';

export const CreateUserSchema = z.object({
  name: z.string({
    required_error: 'Name is required',
  }).trim().min(1, 'Name cannot be empty'),
  email: z.string({
    required_error: 'Email is required',
  }).trim().email('Invalid email format'),
});

export type CreateUserDto = z.infer<typeof CreateUserSchema>;

export const UpdateUserSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').optional(),
  email: z.string().trim().email('Invalid email format').optional(),
}).refine((data) => data.name !== undefined || data.email !== undefined, {
  message: 'At least one field (name or email) must be provided for update',
});

export type UpdateUserDto = z.infer<typeof UpdateUserSchema>;

export const UserIdParamSchema = z.object({
  id: z.string().uuid('Invalid user ID format. Must be a valid UUID.'),
});

export type UserIdParamDto = z.infer<typeof UserIdParamSchema>;
