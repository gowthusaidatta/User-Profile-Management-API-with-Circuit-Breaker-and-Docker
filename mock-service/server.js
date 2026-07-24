const express = require('express');
const app = express();

const PORT = process.env.PORT || 8081;

// Parse environment variables
const getFailureRate = () => parseFloat(process.env.MOCK_FAILURE_RATE || '0.0');
const getLatencyMs = () => parseInt(process.env.MOCK_LATENCY_MS || '50', 10);

app.get('/enrich', async (req, res) => {
  const userId = req.query.userId;
  const failureRate = getFailureRate();
  const latencyMs = getLatencyMs();

  console.log(`[Mock Service] Received request for userId: ${userId} | Failure Rate: ${failureRate} | Latency: ${latencyMs}ms`);

  // Simulate network latency
  if (latencyMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, latencyMs));
  }

  // Simulate random failures
  if (Math.random() < failureRate) {
    const errorStatus = Math.random() < 0.5 ? 503 : 500;
    console.log(`[Mock Service] Simulating failure: status ${errorStatus}`);
    return res.status(errorStatus).json({
      error: errorStatus === 503 ? 'Service Unavailable' : 'Internal Server Error',
    });
  }

  // Successful response
  return res.status(200).json({
    recentActivity: ['login', 'view_item', 'purchase'],
    loyaltyScore: 450,
  });
});

app.listen(PORT, () => {
  console.log(`[Mock Service] Running on port ${PORT}`);
});
