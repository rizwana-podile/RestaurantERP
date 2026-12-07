const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/User');
const authController = require('../controllers/authController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('RestaurantERP authController input validation', () => {
  const origFindById = User.findById;

  afterEach(() => {
    User.findById = origFindById;
  });

  it('rejects non-string email payloads in login to prevent NoSQL operator crashes', async () => {
    const res = mockRes();
    await authController.login({ body: { email: { $ne: '' }, password: 'secret' } }, res, () => {});
    assert.equal(res.statusCode, 400);
  });

  it('validates name, email, password length, and role in register', async () => {
    const shortPass = mockRes();
    await authController.register({ body: { name: 'Bob', email: 'bob@x.com', password: '123' } }, shortPass, () => {});
    assert.equal(shortPass.statusCode, 400);

    const badRole = mockRes();
    await authController.register({ body: { name: 'Bob', email: 'bob@x.com', password: 'password123', role: 'Hacker' } }, badRole, () => {});
    assert.equal(badRole.statusCode, 400);
  });

  it('validates newPassword length in changePassword and enums in updateUserRoleStatus', async () => {
    const passRes = mockRes();
    await authController.changePassword(
      { user: { _id: 'u-1' }, body: { currentPassword: 'old', newPassword: '12' } },
      passRes,
      () => {}
    );
    assert.equal(passRes.statusCode, 400);

    const roleRes = mockRes();
    await authController.updateUserRoleStatus(
      { params: { id: 'u-1' }, body: { role: 'InvalidRole' } },
      roleRes,
      () => {}
    );
    assert.equal(roleRes.statusCode, 400);

    User.findById = () => ({
      select: async () => ({
        _id: 'u-1',
        name: 'Alice',
        email: 'alice@restaurant.com',
        role: 'Waiter',
        phone: '123',
        status: 'Active',
        password: 'hashed_secret_should_not_leak',
        save: async () => {}
      })
    });
    const okRes = mockRes();
    await authController.updateUserRoleStatus(
      { params: { id: 'u-1' }, body: { role: 'Cashier', status: 'Inactive' } },
      okRes,
      () => {}
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.user.password, undefined);
    assert.equal(okRes.body.user.role, 'Cashier');
  });
});
