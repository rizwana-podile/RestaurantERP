const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const Order = require('../models/Order');
const AuditLog = require('../models/AuditLog');
const kitchenController = require('../controllers/kitchenController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('RestaurantERP kitchenController status validation', () => {
  const origFindById = Order.findById;
  const origAuditCreate = AuditLog.create;

  afterEach(() => {
    Order.findById = origFindById;
    AuditLog.create = origAuditCreate;
  });

  it('rejects unsupported kitchen statuses with 400', async () => {
    const res = mockRes();
    await kitchenController.updateKitchenStatus(
      { params: { id: 'ord-1' }, body: { status: 'Invalid' } },
      res,
      () => {}
    );
    assert.equal(res.statusCode, 400);
  });

  it('blocks updates on completed or cancelled orders', async () => {
    Order.findById = async () => ({ _id: 'ord-1', orderStatus: 'Cancelled', items: [] });
    const res = mockRes();
    await kitchenController.updateKitchenStatus(
      { params: { id: 'ord-1' }, body: { status: 'Preparing' } },
      res,
      () => {}
    );
    assert.equal(res.statusCode, 400);
  });

  it('updates order and item statuses when valid', async () => {
    AuditLog.create = async () => ({});
    const order = {
      _id: 'ord-2',
      orderNumber: 'ORD-2026-00001',
      orderStatus: 'Pending',
      items: [{ name: 'Pasta', status: 'Pending' }],
      save: async () => {}
    };
    Order.findById = async () => order;

    const res = mockRes();
    await kitchenController.updateKitchenStatus(
      { params: { id: 'ord-2' }, body: { status: 'Ready' }, headers: {}, socket: {} },
      res,
      () => {}
    );
    assert.equal(res.statusCode, 200);
    assert.equal(order.orderStatus, 'Ready');
    assert.equal(order.items[0].status, 'Ready');
  });
});
