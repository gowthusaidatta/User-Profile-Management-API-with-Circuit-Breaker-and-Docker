"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const errors_1 = require("../middleware/errors");
const enrichment_client_1 = require("./enrichment.client");
const uuid_1 = require("uuid");
class UserService {
    uow;
    enrichmentClient;
    constructor(uow, enrichmentClient = new enrichment_client_1.EnrichmentClient()) {
        this.uow = uow;
        this.enrichmentClient = enrichmentClient;
    }
    async createUser(dto) {
        await this.uow.startTransaction();
        try {
            const existingUser = await this.uow.users.findByEmail(dto.email);
            if (existingUser) {
                throw new errors_1.ConflictError(`User with email '${dto.email}' already exists.`);
            }
            const newUser = {
                id: (0, uuid_1.v4)(),
                name: dto.name,
                email: dto.email,
                registrationDate: new Date(),
            };
            const created = await this.uow.users.create(newUser);
            await this.uow.commit();
            return created;
        }
        catch (error) {
            await this.uow.rollback();
            throw error;
        }
    }
    async getUserById(id) {
        const user = await this.uow.users.findById(id);
        if (!user) {
            throw new errors_1.NotFoundError(`User with ID '${id}' was not found.`);
        }
        return user;
    }
    async getEnrichedUser(id) {
        const user = await this.getUserById(id);
        try {
            const enrichmentData = await this.enrichmentClient.fetchEnrichmentData(id);
            return {
                id: user.id,
                name: user.name,
                email: user.email,
                registrationDate: user.registrationDate,
                enrichedDataStatus: 'success',
                enrichedData: enrichmentData,
            };
        }
        catch (error) {
            console.warn(`[UserService] Enriched details unavailable for user ${id}. Falling back. Error:`, error.message || error);
            return {
                id: user.id,
                name: user.name,
                email: user.email,
                registrationDate: user.registrationDate,
                enrichedDataStatus: 'unavailable',
                enrichedData: null,
            };
        }
    }
    async updateUser(id, dto) {
        await this.uow.startTransaction();
        try {
            const user = await this.uow.users.findById(id);
            if (!user) {
                throw new errors_1.NotFoundError(`User with ID '${id}' was not found.`);
            }
            if (dto.email && dto.email !== user.email) {
                const existingEmail = await this.uow.users.findByEmail(dto.email);
                if (existingEmail) {
                    throw new errors_1.ConflictError(`User with email '${dto.email}' already exists.`);
                }
            }
            const updated = await this.uow.users.update(id, dto);
            if (!updated) {
                throw new errors_1.NotFoundError(`User with ID '${id}' was not found.`);
            }
            await this.uow.commit();
            return updated;
        }
        catch (error) {
            await this.uow.rollback();
            throw error;
        }
    }
    async deleteUser(id) {
        await this.uow.startTransaction();
        try {
            const user = await this.uow.users.findById(id);
            if (!user) {
                throw new errors_1.NotFoundError(`User with ID '${id}' was not found.`);
            }
            const deleted = await this.uow.users.delete(id);
            if (!deleted) {
                throw new errors_1.NotFoundError(`User with ID '${id}' was not found.`);
            }
            await this.uow.commit();
        }
        catch (error) {
            await this.uow.rollback();
            throw error;
        }
    }
}
exports.UserService = UserService;
