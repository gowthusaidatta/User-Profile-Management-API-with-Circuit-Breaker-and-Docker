"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
const promise_1 = __importDefault(require("mysql2/promise"));
const config_1 = require("./config");
// Create a connection pool to the database
exports.pool = promise_1.default.createPool({
    host: config_1.config.DB_HOST,
    port: config_1.config.DB_PORT,
    user: config_1.config.DB_USER,
    password: config_1.config.DB_PASSWORD,
    database: config_1.config.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
});
