/**
 * In-memory sliding-window rate limiter middleware.
 */
const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 30, message = 'Too many requests, please try again later.' } = {}) => {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || (req.connection && req.connection.remoteAddress) || 'unknown';
    const now = Date.now();
    const timestamps = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

    if (timestamps.length >= max) {
      const retryAfterSec = Math.ceil((timestamps[0] + windowMs - now) / 1000);
      res.setHeader('Retry-After', String(Math.max(retryAfterSec, 1)));
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', '0');
      return res.status(429).json({ success: false, message });
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(max - timestamps.length));
    return next();
  };
};

module.exports = { createRateLimiter };
