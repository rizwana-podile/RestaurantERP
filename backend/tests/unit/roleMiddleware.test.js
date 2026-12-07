const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { authorizeRoles } = require('../../middleware/roleMiddleware');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('authorizeRoles RBAC middleware', () => {
  it('returns 401 when req.user is missing', () => {
    const middleware = authorizeRoles('Cashier');
    const res = mockRes();
    let called = false;
    middleware({}, res, () => { called = true; });
    assert.equal(called, false);
    assert.equal(res.statusCode, 401);
  });

  it('allows Super Admin regardless of allowedRoles list', () => {
    const middleware = authorizeRoles('Chef');
    const res = mockRes();
    let called = false;
    middleware({ user: { role: 'Super Admin' } }, res, () => { called = true; });
    assert.equal(called, true);
  });

  it('allows matching role and rejects unauthorized roles with 403', () => {
    const middleware = authorizeRoles('Chef', 'Restaurant Manager');
    let chefAllowed = false;
    middleware({ user: { role: 'Chef' } }, mockRes(), () => { chefAllowed = true; });
    assert.equal(chefAllowed, true);

    const waiterRes = mockRes();
    let waiterAllowed = false;
    middleware({ user: { role: 'Waiter' } }, waiterRes, () => { waiterAllowed = true; });
    assert.equal(waiterAllowed, false);
    assert.equal(waiterRes.statusCode, 403);
    assert.deepEqual(waiterRes.body.requiredRoles, ['Chef', 'Restaurant Manager']);
  });
});
