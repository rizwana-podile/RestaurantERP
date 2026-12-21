const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Table = require('../../models/Table');
const auditLogger = require('../../utils/auditLogger');
const controller = require('../../controllers/tableController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('tableController validation and guards', () => {
  beforeEach(() => {
    auditLogger.logAudit = async () => {};
  });

  it('rejects missing tableNumber and out-of-range capacity', async () => {
    const res1 = makeRes();
    await controller.createTable({ body: { section: 'Main Hall' } }, res1, (e) => { throw e; });
    assert.equal(res1.statusCode, 400);

    const res2 = makeRes();
    await controller.createTable({ body: { tableNumber: 'T1', capacity: 0 } }, res2, (e) => { throw e; });
    assert.equal(res2.statusCode, 400);
  });

  it('rejects invalid status values in updateTableStatus', async () => {
    const res = makeRes();
    await controller.updateTableStatus({ params: { id: new mongoose.Types.ObjectId().toString() }, body: { status: 'Destroyed' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
  });

  it('prevents renaming a table to a duplicate tableNumber', async () => {
    const id = new mongoose.Types.ObjectId().toString();
    Table.findById = async () => ({ _id: id, tableNumber: 'T1', section: 'Main Hall', capacity: 4, status: 'Available', save: async () => {} });
    Table.findOne = async () => ({ _id: 'other', tableNumber: 'T2' });

    const res = makeRes();
    await controller.updateTable({ params: { id }, body: { tableNumber: 'T2' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 409);
  });
});
