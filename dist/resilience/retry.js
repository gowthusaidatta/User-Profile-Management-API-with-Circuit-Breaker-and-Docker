"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.retryWithBackoff = retryWithBackoff;
async function retryWithBackoff(fn, config, isTransientError = isStandardTransientError) {
    let attempt = 0;
    while (true) {
        attempt++;
        try {
            return await fn();
        }
        catch (error) {
            if (attempt >= config.maxAttempts || !isTransientError(error)) {
                throw error;
            }
            // Calculate exponential backoff delay (baseDelayMs * 2^(attempt-1))
            const delay = config.baseDelayMs * Math.pow(2, attempt - 1);
            // Optional: add up to 10% jitter
            const jitter = Math.random() * 0.1 * delay;
            const finalDelay = delay + jitter;
            console.warn(`[Retry] Attempt ${attempt} failed. Retrying in ${Math.round(finalDelay)}ms due to error: ${error.message || error}`);
            await new Promise((resolve) => setTimeout(resolve, finalDelay));
        }
    }
}
function isStandardTransientError(error) {
    if (error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        return true;
    }
    if (error.response) {
        const status = error.response.status;
        return status >= 500 && status <= 599;
    }
    return true;
}
