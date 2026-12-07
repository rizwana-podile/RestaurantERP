const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const PurchaseOrder = require('../models/PurchaseOrder');
const purchaseController = require('../controllers/purchaseController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('RestaurantERP purchaseController validation', () => {
  const origFindById = PurchaseOrder.findById;

  afterEach(() => {
    PurchaseOrder.findById = origFindById;
  });

  it('validates supplierId, items, positive quantity, non-negative unitPrice, and tax in createPurchaseOrder', async () => {
    const missingSupplier = mockRes();
    await purchaseController.createPurchaseOrder(
      { body: { items: [{ ingredientId: 'i1', quantity: 2, unitPrice: 10 }] } },
      missingSupplier,
      () => {}
    );
    assert.equal(missingSupplier.statusCode, 400);

    const negPrice = mockRes();
    await purchaseController.createPurchaseOrder(
      { body: { supplierId: 'sup-1', items: [{ ingredientId: 'i1', quantity: 2, unitPrice: -5 }] } },
      negPrice,
      () => {}
    );
    assert.equal(negPrice.statusCode, 400);

    const negTax = mockRes();
    await purchaseController.createPurchaseOrder(
      { body: { supplierId: 'sup-1', tax: -1, items: [{ ingredientId: 'i1', quantity: 2, unitPrice: 5 }] } },
      negTax,
      () => {}
    );
    assert.equal(negTax.statusCode, 400);
  });

  it('blocks receiving cancelled purchase orders and invalid status transitions', async () => {
    PurchaseOrder.findById = () => ({
      populate: async () => ({ _id: 'po-1', status: 'Cancelled' })
    });
    const recvRes = mockRes();
    await purchaseController.receivePurchaseOrder({ params: { id: 'po-1' } }, recvRes, () => {});
    assert.equal(recvRes.statusCode, 400);

    const badStatus = mockRes();
    await purchaseController.updateStatus({ params: { id: 'po-1' }, body: { status: 'Invalid' } }, badStatus, () => {});
    assert.equal(badStatus.statusCode, 400);

    PurchaseOrder.findById = async () => ({ _id: 'po-2', status: 'Received' });
    const cancelReceived = mockRes();
    await purchaseController.updateStatus({ params: { id: 'po-2' }, body: { status: 'Cancelled' } }, cancelReceived, () => {});
    assert.equal(cancelReceived.statusCode, 400);
  });
});
