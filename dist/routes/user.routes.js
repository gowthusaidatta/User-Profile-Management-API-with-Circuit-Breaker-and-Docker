"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createUserRouter = createUserRouter;
const express_1 = require("express");
const validation_1 = require("../middleware/validation");
const user_dto_1 = require("../dto/user.dto");
function createUserRouter(userController) {
    const router = (0, express_1.Router)();
    router.post('/', (0, validation_1.validateBody)(user_dto_1.CreateUserSchema), userController.createUser);
    router.get('/:id', (0, validation_1.validateParams)(user_dto_1.UserIdParamSchema), userController.getUser);
    router.get('/:id/enriched', (0, validation_1.validateParams)(user_dto_1.UserIdParamSchema), userController.getEnrichedUser);
    router.put('/:id', (0, validation_1.validateParams)(user_dto_1.UserIdParamSchema), (0, validation_1.validateBody)(user_dto_1.UpdateUserSchema), userController.updateUser);
    router.delete('/:id', (0, validation_1.validateParams)(user_dto_1.UserIdParamSchema), userController.deleteUser);
    return router;
}
