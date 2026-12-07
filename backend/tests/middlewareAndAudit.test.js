const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const errorHandler = require('../middleware/errorHandler');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const AuditLog = require('../models/AuditLog');
const { logAudit } = require('../utils/auditLogger');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('RestaurantERP middleware and auditLogger', () => {
  const origAuditCreate = AuditLog.create;
  const origEnv = process.env.NODE_ENV;

  afterEach(() => {
    AuditLog.create = origAuditCreate;
    process.env.NODE_ENV = origEnv;
  });

  it('returns 400 on malformed JSON SyntaxError and masks 500 errors in production', () => {
    process.env.NODE_ENV = 'test';
    const syntaxErr = new SyntaxError('Unexpected token');
    syntaxErr.status = 400;
    syntaxErr.body = '{bad';
    const jsonRes = mockRes();
    errorHandler(syntaxErr, {}, jsonRes, () => {});
    assert.equal(jsonRes.statusCode, 400);
    assert.match(jsonRes.body.message, /JSON/i);

    process.env.NODE_ENV = 'production';
    const prodRes = mockRes();
    errorHandler(new Error('sensitive db details'), {}, prodRes, () => {});
    assert.equal(prodRes.statusCode, 500);
    assert.equal(prodRes.body.message, 'Internal Server Error');
  });

  it('enforces authorizeRoles for unauthenticated, Super Admin, and unauthorized roles', () => {
    const unauthRes = mockRes();
    let nextCalled = false;
    authorizeRoles('Cashier')({}, unauthRes, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(unauthRes.statusCode, 401);

    let adminOk = false;
    authorizeRoles('Cashier')({ user: { role: 'Super Admin' } }, mockRes(), () => { adminOk = true; });
    assert.equal(adminOk, true);

    const deniedRes = mockRes();
    authorizeRoles('Chef')({ user: { role: 'Waiter' } }, deniedRes, () => {});
    assert.equal(deniedRes.statusCode, 403);
  });

  it('handles synthetic requests without headers or socket in logAudit', async () => {
    let captured = null;
    AuditLog.create = async (doc) => { captured = doc; return doc; };

    await logAudit({ req: { user: { _id: 'u1', name: 'Tester', role: 'Cashier' } }, action: 'TEST', entity: 'Order', entityId: 'o1' });
    assert.equal(captured.ipAddress, '');
    assert.equal(captured.action, 'TEST');
  });
});
