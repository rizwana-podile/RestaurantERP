const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const Ingredient = require('../models/Ingredient');
const inventoryController = require('../controllers/inventoryController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('RestaurantERP inventoryController validation', () => {
  const origFindById = Ingredient.findById;

  afterEach(() => {
    Ingredient.findById = origFindById;
  });

  it('requires non-empty name and sku in createIngredient without throwing TypeError', async () => {
    const res = mockRes();
    await inventoryController.createIngredient({ body: { name: 'Tomato' } }, res, () => {});
    assert.equal(res.statusCode, 400);
  });

  it('validates adjustmentType, positive quantity, and available stock in adjustStock', async () => {
    const badType = mockRes();
    await inventoryController.adjustStock(
      { params: { id: 'ing-1' }, body: { adjustmentType: 'INVALID', quantity: 5 } },
      badType,
      () => {}
    );
    assert.equal(badType.statusCode, 400);

    const negQty = mockRes();
    await inventoryController.adjustStock(
      { params: { id: 'ing-1' }, body: { adjustmentType: 'STOCK_IN', quantity: -5 } },
      negQty,
      () => {}
    );
    assert.equal(negQty.statusCode, 400);

    Ingredient.findById = async () => ({ _id: 'ing-1', currentStock: 3, unit: 'kg' });
    const overDeduct = mockRes();
    await inventoryController.adjustStock(
      { params: { id: 'ing-1' }, body: { adjustmentType: 'STOCK_OUT', quantity: 5 } },
      overDeduct,
      () => {}
    );
    assert.equal(overDeduct.statusCode, 400);
    assert.match(overDeduct.body.message, /insufficient stock/i);
  });
});
