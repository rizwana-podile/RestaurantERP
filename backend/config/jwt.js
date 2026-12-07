const crypto = require('crypto');

let ephemeralDevSecret = null;

/**
 * Resolve the JWT signing secret.
 * In production, JWT_SECRET must be explicitly configured.
 * In non-production environments, falls back to a per-process random secret if unset.
 */
function getJwtSecret() {
  const configured = process.env.JWT_SECRET && process.env.JWT_SECRET.trim();
  if (configured) {
    return configured;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

module.exports = { getJwtSecret };
