const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { calcOrderTotal } = require('../../utils/calcOrderTotal');

describe('calcOrderTotal', () => {
  it('computes subtotal, percentage discount, tax, and grandTotal', () => {
    const res = calcOrderTotal({
      items: [{ price: 200, quantity: 2 }, { price: 100, quantity: 1 }],
      discountType: 'Percentage',
      discountValue: 10,
      taxPercentage: 5
    });
    assert.deepEqual(res, {
      subtotal: 500,
      discountAmount: 50,
      taxAmount: 22.5,
      grandTotal: 472.5
    });
  });

  it('respects zero quantity without defaulting to 1 and clamps negative inputs', () => {
    const res = calcOrderTotal({
      items: [
        { price: 150, quantity: 0 },
        { price: -50, quantity: 3 },
        { price: 100, quantity: -2 },
        { price: 100, quantity: 1 }
      ],
      discountType: 'Flat',
      discountValue: -20,
      taxPercentage: -5
    });
    assert.deepEqual(res, {
      subtotal: 100,
      discountAmount: 0,
      taxAmount: 0,
      grandTotal: 100
    });
  });

  it('caps flat discount at subtotal and percentage discount at 100%', () => {
    const flatCap = calcOrderTotal({ items: [{ price: 80, quantity: 1 }], discountType: 'Flat', discountValue: 500, taxPercentage: 10 });
    assert.equal(flatCap.discountAmount, 80);
    assert.equal(flatCap.grandTotal, 0);

    const pctCap = calcOrderTotal({ items: [{ price: 80, quantity: 1 }], discountType: 'Percentage', discountValue: 150, taxPercentage: 10 });
    assert.equal(pctCap.discountAmount, 80);
    assert.equal(pctCap.grandTotal, 0);
  });
});
