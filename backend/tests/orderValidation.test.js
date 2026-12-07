const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const Order = require('../models/Order');
const orderController = require('../controllers/orderController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('RestaurantERP orderController validation', () => {
  const origFindById = Order.findById;

  afterEach(() => {
    Order.findById = origFindById;
  });

  it('rejects invalid orderType and malformed order items in createOrder', async () => {
    const badType = mockRes();
    await orderController.createOrder(
      { body: { orderType: 'Drone', items: [{ menuItemId: 'm1', name: 'Tea', price: 5, quantity: 1 }] } },
      badType,
      () => {}
    );
    assert.equal(badType.statusCode, 400);

    const zeroQty = mockRes();
    await orderController.createOrder(
      { body: { orderType: 'Dine-in', items: [{ menuItemId: 'm1', name: 'Tea', price: 5, quantity: 0 }] } },
      zeroQty,
      () => {}
    );
    assert.equal(zeroQty.statusCode, 400);

    const negPrice = mockRes();
    await orderController.createOrder(
      { body: { orderType: 'Takeaway', items: [{ menuItemId: 'm1', name: 'Tea', price: -5, quantity: 1 }] } },
      negPrice,
      () => {}
    );
    assert.equal(negPrice.statusCode, 400);
  });

  it('rejects invalid status and terminal order transitions in updateOrderStatus', async () => {
    const badStatus = mockRes();
    await orderController.updateOrderStatus({ params: { id: 'o-1' }, body: { status: 'Unknown' } }, badStatus, () => {});
    assert.equal(badStatus.statusCode, 400);

    Order.findById = async () => ({ _id: 'o-1', orderStatus: 'Cancelled', items: [] });
    const terminalRes = mockRes();
    await orderController.updateOrderStatus({ params: { id: 'o-1' }, body: { status: 'Completed' } }, terminalRes, () => {});
    assert.equal(terminalRes.statusCode, 400);
  });
});
