const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { calcOrderTotal } = require('../utils/calcOrderTotal');

describe('RestaurantERP calcOrderTotal', () => {
  it('calculates percentage and flat discounts with tax accurately', () => {
    const pct = calcOrderTotal({
      items: [{ price: 20, quantity: 2 }, { price: 10, quantity: 1 }],
      discountType: 'Percentage',
      discountValue: 10,
      taxPercentage: 5
    });
    assert.deepEqual(pct, {
      subtotal: 50,
      discountAmount: 5,
      taxAmount: 2.25,
      grandTotal: 47.25
    });

    const flat = calcOrderTotal({
      items: [{ price: 30, quantity: 1 }],
      discountType: 'Flat',
      discountValue: 50,
      taxPercentage: 10
    });
    assert.deepEqual(flat, {
      subtotal: 30,
      discountAmount: 30,
      taxAmount: 0,
      grandTotal: 0
    });
  });

  it('treats explicit zero quantity as zero instead of 1 and clamps negative inputs', () => {
    const zeroQty = calcOrderTotal({
      items: [{ price: 25, quantity: 0 }],
      discountValue: -10,
      taxPercentage: -5
    });
    assert.deepEqual(zeroQty, {
      subtotal: 0,
      discountAmount: 0,
      taxAmount: 0,
      grandTotal: 0
    });

    const negPrice = calcOrderTotal({
      items: [{ price: -15, quantity: 2 }],
      taxPercentage: 150
    });
    assert.deepEqual(negPrice, {
      subtotal: 0,
      discountAmount: 0,
      taxAmount: 0,
      grandTotal: 0
    });

    assert.deepEqual(calcOrderTotal(), {
      subtotal: 0,
      discountAmount: 0,
      taxAmount: 0,
      grandTotal: 0
    });
  });
});
