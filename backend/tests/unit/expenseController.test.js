const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Expense = require('../../models/Expense');
const auditLogger = require('../../utils/auditLogger');
const controller = require('../../controllers/expenseController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('expenseController validation and guards', () => {
  beforeEach(() => {
    auditLogger.logAudit = async () => {};
  });

  it('rejects reversed date range in getExpenses', async () => {
    const res = makeRes();
    await controller.getExpenses({ query: { startDate: '2026-12-10', endDate: '2026-12-01' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /startDate/i);
  });

  it('rejects negative or NaN amounts in createExpense', async () => {
    const res = makeRes();
    await controller.createExpense({ body: { title: 'Gas', category: 'Utilities' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);

    const res2 = makeRes();
    await controller.createExpense({ body: { title: 'Gas', category: 'Other', amount: -50 } }, res2, (e) => { throw e; });
    assert.equal(res2.statusCode, 400);
  });

  it('ignores spoofed recordedBy during updateExpense', async () => {
    let capturedUpdate;
    Expense.findByIdAndUpdate = async (id, update) => { capturedUpdate = update; return { _id: id, ...update }; };
    const res = makeRes();
    await controller.updateExpense({ params: { id: new mongoose.Types.ObjectId().toString() }, body: { title: 'Rent', recordedBy: 'spoofed' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(capturedUpdate.recordedBy, undefined);
  });

  it('returns 404 when deleting a missing expense', async () => {
    Expense.findByIdAndDelete = async () => null;
    const res = makeRes();
    await controller.deleteExpense({ params: { id: new mongoose.Types.ObjectId().toString() } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 404);
  });
});
