// Serverless-safe in-memory rate limiter

type RateLimitRecord = {
  lastRequestTime: number;
};

const ipCache = new Map<string, RateLimitRecord>();
let lastCleanupTime = Date.now();

// Clean up old cache items inline to prevent memory leaks in long-running instances
function cleanupCache() {
  const now = Date.now();
  // Run cleanup at most once every 5 minutes
  if (now - lastCleanupTime < 300000) return;

  for (const [ip, record] of ipCache.entries()) {
    if (now - record.lastRequestTime > 300000) { // 5 minutes of inactivity
      ipCache.delete(ip);
    }
  }
  lastCleanupTime = now;
}

export function isRateLimited(ip: string, clicksCount: number): { limited: boolean; reason?: string } {
  cleanupCache();

  const now = Date.now();

  // 1. Validate click counts
  if (clicksCount <= 0 || !Number.isInteger(clicksCount)) {
    return { limited: true, reason: 'Invalid click count structure' };
  }

  // 2. Prevent absurd click volume in a single batch.
  // The client buffers for 1.5 seconds.
  // We allow up to 150 clicks to accommodate rapid multi-finger tapping.
  if (clicksCount > 150) {
    return { limited: true, reason: 'Click rate exceeds human speed (max 150 per batch)' };
  }

  // 3. Prevent rapid API hammering
  const record = ipCache.get(ip);
  if (record) {
    const elapsedMs = now - record.lastRequestTime;
    // Allow at most one request every 1.0 second.
    if (elapsedMs < 1000) {
      return { limited: true, reason: 'Requests too frequent (minimum 1.0s between batches)' };
    }
  }

  // Record this request
  ipCache.set(ip, { lastRequestTime: now });
  return { limited: false };
}
