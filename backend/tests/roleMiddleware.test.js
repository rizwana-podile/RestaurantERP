const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { authorizeRoles, hasAuthorizedRole } = require('../middleware/roleMiddleware');

function mkRes() {
  return { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
}

describe('RestaurantERP roleMiddleware', () => {
  it('returns 401 when req or req.user is missing', () => {
    const res = mkRes();
    authorizeRoles('Cashier')(null, res, () => { throw new Error('should not pass'); });
    assert.equal(res.statusCode, 401);
  });

  it('normalizes role casing and allows Super Admin bypass', () => {
    assert.equal(hasAuthorizedRole(' super admin ', ['Chef']), true);
    assert.equal(hasAuthorizedRole('cashier', ['Cashier', 'Waiter']), true);
    assert.equal(hasAuthorizedRole('Waiter', ['Chef']), false);
    const denied = mkRes();
    authorizeRoles('Chef')({ user: { role: 'Waiter' } }, denied, () => { throw new Error('should deny'); });
    assert.equal(denied.statusCode, 403);
  });
});
