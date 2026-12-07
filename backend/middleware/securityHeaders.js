/**
 * Apply baseline HTTP security headers without extra runtime dependencies.
 */
const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
};

const getAllowedOrigins = (envValue = process.env.CORS_ORIGINS) => {
  if (!envValue || !envValue.trim()) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return envValue.split(',').map((o) => o.trim()).filter(Boolean);
};

const buildCorsOptions = (envValue = process.env.CORS_ORIGINS) => {
  const allowed = getAllowedOrigins(envValue);
  return {
    origin: (origin, callback) => {
      if (!origin || allowed.includes('*') || allowed.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS policy`));
    },
    credentials: true
  };
};

module.exports = { securityHeaders, getAllowedOrigins, buildCorsOptions };
