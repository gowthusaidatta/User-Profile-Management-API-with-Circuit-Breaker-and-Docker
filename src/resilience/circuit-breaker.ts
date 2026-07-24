import { AppError } from '../middleware/errors';

export class CircuitBreakerOpenError extends AppError {
  constructor(message: string) {
    super(503, 'CIRCUIT_BREAKER_OPEN', message);
  }
}

export type CircuitBreakerState = 'CLOSED' | 'OPEN' | 'HALF-OPEN';

export interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeoutMs: number;
  halfOpenSuccessThreshold: number;
}

export class CircuitBreaker {
  private state: CircuitBreakerState = 'CLOSED';
  private failureCount = 0;
  private successCount = 0;
  private lastStateChangedAt: number = Date.now();

  constructor(
    private config: CircuitBreakerConfig,
    private name: string = 'Default'
  ) {}

  getState(): CircuitBreakerState {
    this.checkStateTransition();
    return this.state;
  }

  getFailureCount(): number {
    return this.failureCount;
  }

  getSuccessCount(): number {
    return this.successCount;
  }

  private checkStateTransition(): void {
    if (this.state === 'OPEN') {
      const elapsed = Date.now() - this.lastStateChangedAt;
      if (elapsed >= this.config.resetTimeoutMs) {
        this.transitionTo('HALF-OPEN');
      }
    }
  }

  private transitionTo(newState: CircuitBreakerState): void {
    const oldState = this.state;
    this.state = newState;
    this.lastStateChangedAt = Date.now();
    
    if (newState === 'CLOSED') {
      this.failureCount = 0;
      this.successCount = 0;
    } else if (newState === 'OPEN') {
      this.successCount = 0;
    } else if (newState === 'HALF-OPEN') {
      this.successCount = 0;
      this.failureCount = 0;
    }
    
    console.log(`[Circuit Breaker - ${this.name}] State transition: ${oldState} -> ${newState}`);
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    this.checkStateTransition();

    if (this.state === 'OPEN') {
      throw new CircuitBreakerOpenError(`Circuit Breaker for '${this.name}' is OPEN. Requests are temporarily blocked.`);
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure(error);
      throw error;
    }
  }

  private onSuccess(): void {
    if (this.state === 'HALF-OPEN') {
      this.successCount++;
      console.log(`[Circuit Breaker - ${this.name}] Success in HALF-OPEN state: ${this.successCount}/${this.config.halfOpenSuccessThreshold}`);
      if (this.successCount >= this.config.halfOpenSuccessThreshold) {
        this.transitionTo('CLOSED');
      }
    } else if (this.state === 'CLOSED') {
      this.failureCount = 0;
    }
  }

  private onFailure(error: any): void {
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
    } else if (this.state === 'HALF-OPEN') {
      console.log(`[Circuit Breaker - ${this.name}] Failure in HALF-OPEN state. Re-tripping circuit.`);
      this.transitionTo('OPEN');
    }
  }

  // Force state wrapper for testing
  forceState(state: CircuitBreakerState): void {
    this.state = state;
    this.lastStateChangedAt = Date.now();
    this.failureCount = 0;
    this.successCount = 0;
  }
}
