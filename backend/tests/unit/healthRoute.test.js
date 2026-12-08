const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { app } = require('../../server');

function invokeApp(method, url) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.headers = { host: 'localhost' };
    req.socket = { remoteAddress: '127.0.0.1' };

    const chunks = [];
    const headers = {};
    const res = new EventEmitter();
    res.statusCode = 200;
    res.setHeader = (k, v) => { headers[k.toLowerCase()] = v; };
    res.getHeader = (k) => headers[k.toLowerCase()];
    res.removeHeader = (k) => { delete headers[k.toLowerCase()]; };
    res.writeHead = (code, hdrs = {}) => {
      res.statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) res.setHeader(k, v);
    };
    res.write = (chunk) => { chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))); };
    res.end = (chunk) => {
      if (chunk) res.write(chunk);
      const bodyText = Buffer.concat(chunks).toString('utf8');
      resolve({ statusCode: res.statusCode, headers, body: bodyText ? JSON.parse(bodyText) : null });
    };

    app(req, res);
  });
}

describe('RestaurantERP HTTP app routes', () => {
  it('serves GET /api/health and returns 404 JSON on unknown routes', async () => {
    const health = await invokeApp('GET', '/api/health');
    assert.equal(health.statusCode, 200);
    assert.equal(health.body.status, 'online');

    const notFound = await invokeApp('GET', '/api/does-not-exist');
    assert.equal(notFound.statusCode, 404);
    assert.equal(notFound.body.success, false);
  });
});
