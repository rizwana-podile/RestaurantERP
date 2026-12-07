const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const Order = require('../models/Order');
const billingController = require('../controllers/billingController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('RestaurantERP billingController validation', () => {
  const origFindById = Order.findById;

  afterEach(() => {
    Order.findById = origFindById;
  });

  it('requires orderId and valid paymentMethod in processPayment', async () => {
    const missingOrder = mockRes();
    await billingController.processPayment({ body: { paymentMethod: 'Cash' } }, missingOrder, () => {});
    assert.equal(missingOrder.statusCode, 400);

    const badMethod = mockRes();
    await billingController.processPayment({ body: { orderId: 'o-1', paymentMethod: 'Bitcoin' } }, badMethod, () => {});
    assert.equal(badMethod.statusCode, 400);
  });

  it('blocks payment for cancelled or already paid orders', async () => {
    Order.findById = async () => ({ _id: 'o-1', orderStatus: 'Cancelled', paymentStatus: 'Pending' });
    const cancelledRes = mockRes();
    await billingController.processPayment({ body: { orderId: 'o-1', paymentMethod: 'Card' } }, cancelledRes, () => {});
    assert.equal(cancelledRes.statusCode, 400);

    Order.findById = async () => ({ _id: 'o-2', orderStatus: 'Served', paymentStatus: 'Paid' });
    const paidRes = mockRes();
    await billingController.processPayment({ body: { orderId: 'o-2', paymentMethod: 'UPI' } }, paidRes, () => {});
    assert.equal(paidRes.statusCode, 400);
  });
});
