"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CircuitBreaker = exports.CircuitBreakerOpenError = void 0;
const errors_1 = require("../middleware/errors");
class CircuitBreakerOpenError extends errors_1.AppError {
    constructor(message) {
        super(503, 'CIRCUIT_BREAKER_OPEN', message);
    }
}
exports.CircuitBreakerOpenError = CircuitBreakerOpenError;
class CircuitBreaker {
    config;
    name;
    state = 'CLOSED';
    failureCount = 0;
    successCount = 0;
    lastStateChangedAt = Date.now();
    constructor(config, name = 'Default') {
        this.config = config;
        this.name = name;
    }
    getState() {
        this.checkStateTransition();
        return this.state;
    }
    getFailureCount() {
        return this.failureCount;
    }
    getSuccessCount() {
        return this.successCount;
    }
    checkStateTransition() {
        if (this.state === 'OPEN') {
            const elapsed = Date.now() - this.lastStateChangedAt;
            if (elapsed >= this.config.resetTimeoutMs) {
                this.transitionTo('HALF-OPEN');
            }
        }
    }
    transitionTo(newState) {
        const oldState = this.state;
        this.state = newState;
        this.lastStateChangedAt = Date.now();
        if (newState === 'CLOSED') {
            this.failureCount = 0;
            this.successCount = 0;
        }
        else if (newState === 'OPEN') {
            this.successCount = 0;
        }
        else if (newState === 'HALF-OPEN') {
            this.successCount = 0;
            this.failureCount = 0;
        }
        console.log(`[Circuit Breaker - ${this.name}] State transition: ${oldState} -> ${newState}`);
    }
    async execute(fn) {
        this.checkStateTransition();
        if (this.state === 'OPEN') {
            throw new CircuitBreakerOpenError(`Circuit Breaker for '${this.name}' is OPEN. Requests are temporarily blocked.`);
        }
        try {
            const result = await fn();
            this.onSuccess();
            return result;
        }
        catch (error) {
            this.onFailure(error);
            throw error;
        }
    }
    onSuccess() {
        if (this.state === 'HALF-OPEN') {
            this.successCount++;
            console.log(`[Circuit Breaker - ${this.name}] Success in HALF-OPEN state: ${this.successCount}/${this.config.halfOpenSuccessThreshold}`);
            if (this.successCount >= this.config.halfOpenSuccessThreshold) {
                this.transitionTo('CLOSED');
            }
        }
        else if (this.state === 'CLOSED') {
            this.failureCount = 0;
        }
    }
    onFailure(error) {
        if (error instanceof CircuitBreakerOpenError) {
            return;
        }
        console.warn(`[Circuit Breaker - ${this.name}] Operation failed:`, error.message || error);
        if (this.state === 'CLOSED') {
            this.failureCount++;
            console.log(`[Circuit Breaker - ${this.name}] Failure count in CLOSED state: ${this.failureCount}/${this.config.failureThreshold}`);
            if (this.failureCount >= this.config.failureThreshold) {
                this.transitionTo('OPEN');
            }
        }
        else if (this.state === 'HALF-OPEN') {
            console.log(`[Circuit Breaker - ${this.name}] Failure in HALF-OPEN state. Re-tripping circuit.`);
            this.transitionTo('OPEN');
        }
    }
    // Force state wrapper for testing
    forceState(state) {
        this.state = state;
        this.lastStateChangedAt = Date.now();
        this.failureCount = 0;
        this.successCount = 0;
    }
}
exports.CircuitBreaker = CircuitBreaker;
