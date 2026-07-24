import dotenv from 'dotenv';
import { z } from 'zod';

// Load environment variables from .env file
dotenv.config();

const envSchema = z.object({
  PORT: z.string().transform((val) => parseInt(val, 10)).default('8080'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.string().transform((val) => parseInt(val, 10)).default('3306'),
  DB_USER: z.string().default('admin'),
  DB_PASSWORD: z.string().default('secretpassword'),
  DB_NAME: z.string().default('user_management'),
  
  ENRICHMENT_SERVICE_URL: z.string().default('http://localhost:8081/enrich'),
  ENRICHMENT_TIMEOUT_MS: z.string().transform((val) => parseInt(val, 10)).default('2000'),
  
  CB_FAILURE_THRESHOLD: z.string().transform((val) => parseInt(val, 10)).default('5'),
  CB_RESET_TIMEOUT_MS: z.string().transform((val) => parseInt(val, 10)).default('30000'),
  CB_HALF_OPEN_SUCCESS_THRESHOLD: z.string().transform((val) => parseInt(val, 10)).default('3'),
  
  RETRY_MAX_ATTEMPTS: z.string().transform((val) => parseInt(val, 10)).default('3'),
  RETRY_BASE_DELAY_MS: z.string().transform((val) => parseInt(val, 10)).default('200'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.format());
  process.exit(1);
}

export const config = parsed.data;
export type Config = typeof config;
