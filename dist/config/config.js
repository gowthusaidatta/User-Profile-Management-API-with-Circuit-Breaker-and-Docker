"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
// Load environment variables from .env file
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    PORT: zod_1.z.string().transform((val) => parseInt(val, 10)).default('8080'),
    NODE_ENV: zod_1.z.enum(['development', 'production', 'test']).default('development'),
    DB_HOST: zod_1.z.string().default('localhost'),
    DB_PORT: zod_1.z.string().transform((val) => parseInt(val, 10)).default('3306'),
    DB_USER: zod_1.z.string().default('admin'),
    DB_PASSWORD: zod_1.z.string().default('secretpassword'),
    DB_NAME: zod_1.z.string().default('user_management'),
    ENRICHMENT_SERVICE_URL: zod_1.z.string().default('http://localhost:8081/enrich'),
    ENRICHMENT_TIMEOUT_MS: zod_1.z.string().transform((val) => parseInt(val, 10)).default('2000'),
    CB_FAILURE_THRESHOLD: zod_1.z.string().transform((val) => parseInt(val, 10)).default('5'),
    CB_RESET_TIMEOUT_MS: zod_1.z.string().transform((val) => parseInt(val, 10)).default('30000'),
    CB_HALF_OPEN_SUCCESS_THRESHOLD: zod_1.z.string().transform((val) => parseInt(val, 10)).default('3'),
    RETRY_MAX_ATTEMPTS: zod_1.z.string().transform((val) => parseInt(val, 10)).default('3'),
    RETRY_BASE_DELAY_MS: zod_1.z.string().transform((val) => parseInt(val, 10)).default('200'),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error('Invalid environment configuration:', parsed.error.format());
    process.exit(1);
}
exports.config = parsed.data;
