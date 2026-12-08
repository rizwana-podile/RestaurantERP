const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { securityHeaders, getAllowedOrigins, buildCorsOptions } = require('../../middleware/securityHeaders');

describe('securityHeaders and CORS policy', () => {
  it('sets defensive HTTP security headers and calls next', () => {
    const headers = {};
    let called = false;
    securityHeaders({}, { setHeader: (k, v) => { headers[k] = v; } }, () => { called = true; });
    assert.equal(called, true);
    assert.equal(headers['X-Content-Type-Options'], 'nosniff');
    assert.equal(headers['X-Frame-Options'], 'DENY');
    assert.equal(headers['Referrer-Policy'], 'strict-origin-when-cross-origin');
  });

  it('parses configured CORS origins and blocks unlisted origins', () => {
    const origins = getAllowedOrigins('https://erp.example.com, https://pos.example.com');
    assert.deepEqual(origins, ['https://erp.example.com', 'https://pos.example.com']);

    const opts = buildCorsOptions('https://erp.example.com');
    let allowedResult = null;
    opts.origin('https://erp.example.com', (err, ok) => { allowedResult = { err, ok }; });
    assert.equal(allowedResult.err, null);
    assert.equal(allowedResult.ok, true);

    let blockedErr = null;
    opts.origin('https://evil.example.com', (err) => { blockedErr = err; });
    assert.ok(blockedErr instanceof Error);
  });
});
