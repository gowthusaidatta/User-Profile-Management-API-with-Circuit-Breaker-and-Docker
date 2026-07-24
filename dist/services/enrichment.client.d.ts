import { CircuitBreaker } from '../resilience/circuit-breaker';
export interface EnrichmentData {
    recentActivity: string[];
    loyaltyScore: number;
}
export declare class EnrichmentClient {
    private circuitBreaker;
    constructor();
    getBreaker(): CircuitBreaker;
    fetchEnrichmentData(userId: string): Promise<EnrichmentData>;
}
