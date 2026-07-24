import { AppError } from '../middleware/errors';
export declare class CircuitBreakerOpenError extends AppError {
    constructor(message: string);
}
export type CircuitBreakerState = 'CLOSED' | 'OPEN' | 'HALF-OPEN';
export interface CircuitBreakerConfig {
    failureThreshold: number;
    resetTimeoutMs: number;
    halfOpenSuccessThreshold: number;
}
export declare class CircuitBreaker {
    private config;
    private name;
    private state;
    private failureCount;
    private successCount;
    private lastStateChangedAt;
    constructor(config: CircuitBreakerConfig, name?: string);
    getState(): CircuitBreakerState;
    getFailureCount(): number;
    getSuccessCount(): number;
    private checkStateTransition;
    private transitionTo;
    execute<T>(fn: () => Promise<T>): Promise<T>;
    private onSuccess;
    private onFailure;
    forceState(state: CircuitBreakerState): void;
}
