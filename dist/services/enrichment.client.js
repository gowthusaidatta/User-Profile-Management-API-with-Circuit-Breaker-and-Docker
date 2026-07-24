"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnrichmentClient = void 0;
const axios_1 = __importDefault(require("axios"));
const config_1 = require("../config/config");
const circuit_breaker_1 = require("../resilience/circuit-breaker");
const retry_1 = require("../resilience/retry");
class EnrichmentClient {
    circuitBreaker;
    constructor() {
        this.circuitBreaker = new circuit_breaker_1.CircuitBreaker({
            failureThreshold: config_1.config.CB_FAILURE_THRESHOLD,
            resetTimeoutMs: config_1.config.CB_RESET_TIMEOUT_MS,
            halfOpenSuccessThreshold: config_1.config.CB_HALF_OPEN_SUCCESS_THRESHOLD,
        }, 'EnrichmentService');
    }
    getBreaker() {
        return this.circuitBreaker;
    }
    async fetchEnrichmentData(userId) {
        const executeCall = async () => {
            const response = await axios_1.default.get(config_1.config.ENRICHMENT_SERVICE_URL, {
                params: { userId },
                timeout: config_1.config.ENRICHMENT_TIMEOUT_MS,
            });
            return response.data;
        };
        const retryCall = () => (0, retry_1.retryWithBackoff)(executeCall, {
            maxAttempts: config_1.config.RETRY_MAX_ATTEMPTS,
            baseDelayMs: config_1.config.RETRY_BASE_DELAY_MS,
        });
        return this.circuitBreaker.execute(retryCall);
    }
}
exports.EnrichmentClient = EnrichmentClient;
