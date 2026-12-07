const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const errorHandler = require('../../middleware/errorHandler');

function runErr(err) {
  const res = {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
  errorHandler(err, {}, res, () => {});
  return res;
}

describe('errorHandler middleware', () => {
  it('returns 400 on malformed JSON SyntaxError', () => {
    const err = new SyntaxError('Unexpected token');
    err.status = 400;
    err.body = '{bad';
    const res = runErr(err);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  });

  it('maps CastError to 404, E11000 to 409, and JWT errors to 401', () => {
    assert.equal(runErr({ name: 'CastError', value: '123', message: 'cast' }).statusCode, 404);
    assert.equal(runErr({ code: 11000, keyValue: { email: 'a@b.com' }, message: 'dup' }).statusCode, 409);
    assert.equal(runErr({ name: 'JsonWebTokenError', message: 'jwt' }).statusCode, 401);
    assert.equal(runErr({ name: 'TokenExpiredError', message: 'exp' }).statusCode, 401);
  });

  it('masks 500 error details in production', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const res = runErr(new Error('sensitive db string'));
    process.env.NODE_ENV = prev;
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.message, 'Internal Server Error');
  });
});
