export interface RetryConfig {
    maxAttempts: number;
    baseDelayMs: number;
}
export declare function retryWithBackoff<T>(fn: () => Promise<T>, config: RetryConfig, isTransientError?: (error: any) => boolean): Promise<T>;
