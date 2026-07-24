import axios from 'axios';
import { config } from '../config/config';
import { CircuitBreaker } from '../resilience/circuit-breaker';
import { retryWithBackoff } from '../resilience/retry';

export interface EnrichmentData {
  recentActivity: string[];
  loyaltyScore: number;
}

export class EnrichmentClient {
  private circuitBreaker: CircuitBreaker;

  constructor() {
    this.circuitBreaker = new CircuitBreaker(
      {
        failureThreshold: config.CB_FAILURE_THRESHOLD,
        resetTimeoutMs: config.CB_RESET_TIMEOUT_MS,
        halfOpenSuccessThreshold: config.CB_HALF_OPEN_SUCCESS_THRESHOLD,
      },
      'EnrichmentService'
    );
  }

  getBreaker(): CircuitBreaker {
    return this.circuitBreaker;
  }

  async fetchEnrichmentData(userId: string): Promise<EnrichmentData> {
    const executeCall = async () => {
      const response = await axios.get<EnrichmentData>(config.ENRICHMENT_SERVICE_URL, {
        params: { userId },
        timeout: config.ENRICHMENT_TIMEOUT_MS,
      });
      return response.data;
    };

    const retryCall = () =>
      retryWithBackoff(executeCall, {
        maxAttempts: config.RETRY_MAX_ATTEMPTS,
        baseDelayMs: config.RETRY_BASE_DELAY_MS,
      });

    return this.circuitBreaker.execute(retryCall);
  }
}
