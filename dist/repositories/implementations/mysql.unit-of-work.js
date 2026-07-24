"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MySqlUnitOfWork = void 0;
const mysql_user_repository_1 = require("./mysql.user.repository");
class MySqlUnitOfWork {
    pool;
    connection = null;
    _users = null;
    constructor(pool) {
        this.pool = pool;
    }
    get users() {
        if (this.connection) {
            if (!this._users) {
                this._users = new mysql_user_repository_1.MySqlUserRepository(this.connection);
            }
            return this._users;
        }
        return new mysql_user_repository_1.MySqlUserRepository(this.pool);
    }
    async startTransaction() {
        if (this.connection) {
            throw new Error('Transaction already in progress');
        }
        this.connection = await this.pool.getConnection();
        await this.connection.beginTransaction();
        this._users = new mysql_user_repository_1.MySqlUserRepository(this.connection);
    }
    async commit() {
        if (!this.connection) {
            throw new Error('No transaction in progress');
        }
        try {
            await this.connection.commit();
        }
        finally {
            await this.release();
        }
    }
    async rollback() {
        if (!this.connection) {
            throw new Error('No transaction in progress');
        }
        try {
            await this.connection.rollback();
        }
        finally {
            await this.release();
        }
    }
    async release() {
        if (this.connection) {
            this.connection.release();
            this.connection = null;
            this._users = null;
        }
    }
}
exports.MySqlUnitOfWork = MySqlUnitOfWork;
