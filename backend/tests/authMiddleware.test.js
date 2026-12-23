const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { parseBearerToken, resolveJwtSecret } = require('../middleware/authMiddleware');

describe('RestaurantERP authMiddleware helpers', () => {
  const prevSecret = process.env.JWT_SECRET;
  const prevEnv = process.env.NODE_ENV;
  afterEach(() => {
    if (prevSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = prevSecret;
    if (prevEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = prevEnv;
  });

  it('strictly parses Bearer tokens', () => {
    assert.equal(parseBearerToken('Bearer tok.123.sig'), 'tok.123.sig');
    assert.equal(parseBearerToken('BearerFoo tok'), null);
    assert.equal(parseBearerToken('Basic abc'), null);
    assert.equal(parseBearerToken('Bearer a b'), null);
    assert.equal(parseBearerToken(null), null);
  });

  it('rejects missing JWT_SECRET in production and generates ephemeral dev secret', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'production';
    assert.throws(() => resolveJwtSecret(), /JWT_SECRET/);
    process.env.NODE_ENV = 'development';
    assert.ok(resolveJwtSecret().length >= 32);
  });
});
