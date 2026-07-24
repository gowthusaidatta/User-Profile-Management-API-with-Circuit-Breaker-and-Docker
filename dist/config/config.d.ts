export declare const config: {
    PORT: number;
    NODE_ENV: "development" | "production" | "test";
    DB_HOST: string;
    DB_PORT: number;
    DB_USER: string;
    DB_PASSWORD: string;
    DB_NAME: string;
    ENRICHMENT_SERVICE_URL: string;
    ENRICHMENT_TIMEOUT_MS: number;
    CB_FAILURE_THRESHOLD: number;
    CB_RESET_TIMEOUT_MS: number;
    CB_HALF_OPEN_SUCCESS_THRESHOLD: number;
    RETRY_MAX_ATTEMPTS: number;
    RETRY_BASE_DELAY_MS: number;
};
export type Config = typeof config;
