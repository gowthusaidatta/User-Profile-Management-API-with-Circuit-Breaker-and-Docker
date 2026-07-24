import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { validateBody, validateParams } from '../middleware/validation';
import { CreateUserSchema, UpdateUserSchema, UserIdParamSchema } from '../dto/user.dto';

export function createUserRouter(userController: UserController): Router {
  const router = Router();

  router.post(
    '/',
    validateBody(CreateUserSchema),
    userController.createUser
  );

  router.get(
    '/:id',
    validateParams(UserIdParamSchema),
    userController.getUser
  );

  router.get(
    '/:id/enriched',
    validateParams(UserIdParamSchema),
    userController.getEnrichedUser
  );

  router.put(
    '/:id',
    validateParams(UserIdParamSchema),
    validateBody(UpdateUserSchema),
    userController.updateUser
  );

  router.delete(
    '/:id',
    validateParams(UserIdParamSchema),
    userController.deleteUser
  );

  return router;
}
