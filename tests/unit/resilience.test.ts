import { CircuitBreaker, CircuitBreakerOpenError } from '../../src/resilience/circuit-breaker';
import { retryWithBackoff } from '../../src/resilience/retry';

describe('Retry with Exponential Backoff', () => {
  it('should return result if the operation succeeds on first attempt', async () => {
    const fn = jest.fn().mockResolvedValue('success-data');
    const result = await retryWithBackoff(fn, { maxAttempts: 3, baseDelayMs: 2 });
    
    expect(result).toBe('success-data');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should retry up to maxAttempts on failures and throw the final error', async () => {
    const fn = jest.fn().mockRejectedValue(new Error('transient failure'));
    
    await expect(
      retryWithBackoff(fn, { maxAttempts: 3, baseDelayMs: 2 })
    ).rejects.toThrow('transient failure');

    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('should return result if it succeeds after failing first attempts', async () => {
    let attempts = 0;
    const fn = jest.fn().mockImplementation(async () => {
      attempts++;
      if (attempts < 3) {
        throw new Error('transient failure');
      }
      return 'recovered-data';
    });

    const result = await retryWithBackoff(fn, { maxAttempts: 3, baseDelayMs: 2 });
    expect(result).toBe('recovered-data');
    expect(fn).toHaveBeenCalledTimes(3);
  });
});

describe('Circuit Breaker State Machine', () => {
  const cbConfig = {
    failureThreshold: 3,
    resetTimeoutMs: 100,
    halfOpenSuccessThreshold: 2,
  };

  it('should start in CLOSED state and execute tasks successfully', async () => {
    const cb = new CircuitBreaker(cbConfig, 'TestBreaker');
    expect(cb.getState()).toBe('CLOSED');

    const fn = jest.fn().mockResolvedValue('ok');
    const result = await cb.execute(fn);

    expect(result).toBe('ok');
    expect(cb.getState()).toBe('CLOSED');
    expect(cb.getFailureCount()).toBe(0);
  });

  it('should trip to OPEN state after hitting the failure threshold', async () => {
    const cb = new CircuitBreaker(cbConfig, 'TestBreaker');
    const fn = jest.fn().mockRejectedValue(new Error('fail'));

    // Failure 1
    await expect(cb.execute(fn)).rejects.toThrow('fail');
    expect(cb.getState()).toBe('CLOSED');
    
    // Failure 2
    await expect(cb.execute(fn)).rejects.toThrow('fail');
    expect(cb.getState()).toBe('CLOSED');
    
    // Failure 3 (Trips the circuit)
    await expect(cb.execute(fn)).rejects.toThrow('fail');
    expect(cb.getState()).toBe('OPEN');
    expect(cb.getFailureCount()).toBe(3);
  });

  it('should fast-fail requests with CircuitBreakerOpenError when in OPEN state without calling function', async () => {
    const cb = new CircuitBreaker(cbConfig, 'TestBreaker');
    cb.forceState('OPEN');

    const fn = jest.fn();
    await expect(cb.execute(fn)).rejects.toThrow(CircuitBreakerOpenError);
    expect(fn).not.toHaveBeenCalled();
  });

  it('should transition to HALF-OPEN state after reset timeout', async () => {
    const cb = new CircuitBreaker(cbConfig, 'TestBreaker');
    cb.forceState('OPEN');

    // Simulate waiting for resetTimeoutMs
    await new Promise((resolve) => setTimeout(resolve, 110));

    expect(cb.getState()).toBe('HALF-OPEN');
  });

  it('should re-trip to OPEN if a request fails in HALF-OPEN state', async () => {
    const cb = new CircuitBreaker(cbConfig, 'TestBreaker');
    cb.forceState('HALF-OPEN');

    const fn = jest.fn().mockRejectedValue(new Error('fail in half-open'));
    await expect(cb.execute(fn)).rejects.toThrow('fail in half-open');
    expect(cb.getState()).toBe('OPEN');
  });

  it('should transition to CLOSED if success threshold is met in HALF-OPEN state', async () => {
    const cb = new CircuitBreaker(cbConfig, 'TestBreaker');
    cb.forceState('HALF-OPEN');

    const fn = jest.fn().mockResolvedValue('ok');
    
    // Success 1
    await cb.execute(fn);
    expect(cb.getState()).toBe('HALF-OPEN');
    expect(cb.getSuccessCount()).toBe(1);

    // Success 2 (Closes the circuit)
    await cb.execute(fn);
    expect(cb.getState()).toBe('CLOSED');
    expect(cb.getFailureCount()).toBe(0);
    expect(cb.getSuccessCount()).toBe(0);
  });
});
