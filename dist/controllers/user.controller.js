"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserController = void 0;
class UserController {
    userService;
    constructor(userService) {
        this.userService = userService;
    }
    createUser = async (req, res, next) => {
        try {
            const user = await this.userService.createUser(req.body);
            res.status(201).json(user);
        }
        catch (error) {
            next(error);
        }
    };
    getUser = async (req, res, next) => {
        try {
            const user = await this.userService.getUserById(req.params.id);
            res.status(200).json(user);
        }
        catch (error) {
            next(error);
        }
    };
    getEnrichedUser = async (req, res, next) => {
        try {
            const user = await this.userService.getEnrichedUser(req.params.id);
            res.status(200).json(user);
        }
        catch (error) {
            next(error);
        }
    };
    updateUser = async (req, res, next) => {
        try {
            const user = await this.userService.updateUser(req.params.id, req.body);
            res.status(200).json(user);
        }
        catch (error) {
            next(error);
        }
    };
    deleteUser = async (req, res, next) => {
        try {
            await this.userService.deleteUser(req.params.id);
            res.status(204).send();
        }
        catch (error) {
            next(error);
        }
    };
}
exports.UserController = UserController;
