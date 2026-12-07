const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createRateLimiter } = require('../../middleware/rateLimiter');
const { validateLogin, validateRegister } = require('../../middleware/validateRequest');

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; }
  };
}

describe('Auth rate limiter and validation', () => {
  it('blocks requests exceeding max within window with 429', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
    const req = { ip: '10.0.0.1' };
    let nextCount = 0;

    limiter(req, mockRes(), () => { nextCount += 1; });
    limiter(req, mockRes(), () => { nextCount += 1; });
    const thirdRes = mockRes();
    limiter(req, thirdRes, () => { nextCount += 1; });

    assert.equal(nextCount, 2);
    assert.equal(thirdRes.statusCode, 429);
    assert.equal(thirdRes.headers['X-RateLimit-Remaining'], '0');
  });

  it('rejects invalid login and registration payloads with 400', () => {
    const badLogin = mockRes();
    validateLogin({ body: { email: 'not-an-email', password: '' } }, badLogin, () => {});
    assert.equal(badLogin.statusCode, 400);

    const badRole = mockRes();
    validateRegister({ body: { name: 'Alice', email: 'alice@example.com', password: 'secret123', role: 'Hacker' } }, badRole, () => {});
    assert.equal(badRole.statusCode, 400);

    let passed = false;
    validateRegister({ body: { name: 'Alice', email: 'alice@example.com', password: 'secret123', role: 'Waiter' } }, mockRes(), () => { passed = true; });
    assert.equal(passed, true);
  });
});
