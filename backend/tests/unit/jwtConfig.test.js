const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { getJwtSecret } = require('../../config/jwt');

describe('JWT configuration', () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;

    if (originalEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalEnv;
  });

  it('returns configured JWT_SECRET when provided', () => {
    process.env.JWT_SECRET = 'explicit-test-secret-value';
    assert.equal(getJwtSecret(), 'explicit-test-secret-value');
  });

  it('throws in production when JWT_SECRET is missing', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'production';
    assert.throws(() => getJwtSecret(), /JWT_SECRET environment variable must be set in production/);
  });

  it('generates a stable ephemeral secret in development when JWT_SECRET is unset', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'development';
    const first = getJwtSecret();
    const second = getJwtSecret();
    assert.equal(typeof first, 'string');
    assert.ok(first.length >= 32);
    assert.equal(first, second);
  });
});
