const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Order = require('../../models/Order');
const Payment = require('../../models/Payment');
const Table = require('../../models/Table');
const Ingredient = require('../../models/Ingredient');
const Expense = require('../../models/Expense');
const Customer = require('../../models/Customer');
const controller = require('../../controllers/dashboardController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('dashboardController robustness', () => {
  it('handles invalid timestamps, non-array order items, and NaN amounts safely', async () => {
    Payment.find = (q) => {
      if (q && q.createdAt) {
        return Promise.resolve([
          { createdAt: null, grandTotal: NaN },
          { createdAt: new Date(), grandTotal: 120.5 }
        ]);
      }
      return { sort: () => ({ limit: async () => [] }) };
    };
    Order.find = (q) => {
      if (q && q.orderStatus === 'Completed') {
        return Promise.resolve([
          { items: null },
          { items: [{ name: 'Pasta', quantity: 2, price: 15.25 }, { name: 'Bad', quantity: NaN, price: 10 }] }
        ]);
      }
      if (q && q.createdAt) {
        return Promise.resolve([{ createdAt: 'invalid-date', orderStatus: 'Completed' }]);
      }
      return { sort: () => ({ limit: () => ({ populate: async () => [] }) }) };
    };
    Table.find = async () => [{ status: 'Available' }];
    Ingredient.find = async () => [{ _id: '1', name: 'Flour', currentStock: 2, minStockLevel: 5 }];
    Expense.find = async () => [{ amount: NaN }, { amount: 20.5 }];
    Customer.countDocuments = async () => 5;

    const res = makeRes();
    await controller.getDashboardData({}, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.summary.todaySales, 120.5);
    assert.equal(res.body.data.summary.todayExpenses, 20.5);
    assert.equal(res.body.data.summary.netSales, 100);
    assert.equal(res.body.data.popularItems[0].name, 'Pasta');
    assert.equal(res.body.data.popularItems[0].revenue, 30.5);
  });
});
