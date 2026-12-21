const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Supplier = require('../../models/Supplier');
const PurchaseOrder = require('../../models/PurchaseOrder');
const auditLogger = require('../../utils/auditLogger');
const controller = require('../../controllers/supplierController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('supplierController validation and guards', () => {
  beforeEach(() => {
    auditLogger.logAudit = async () => {};
  });

  it('escapes regex metacharacters and rejects invalid status in getSuppliers', async () => {
    const badRes = makeRes();
    await controller.getSuppliers({ query: { status: 'Deleted' } }, badRes, (e) => { throw e; });
    assert.equal(badRes.statusCode, 400);

    let capturedFilter;
    Supplier.find = (f) => { capturedFilter = f; return { sort: async () => [] }; };
    const res = makeRes();
    await controller.getSuppliers({ query: { search: 'Fresh+[Co]' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(capturedFilter.$or[0].name.$regex, 'Fresh\\+\\[Co\\]');
  });

  it('strips outstandingBalance during createSupplier', async () => {
    let saved;
    Supplier.create = async (p) => { saved = p; return { _id: '1', ...p }; };
    const res = makeRes();
    await controller.createSupplier({ body: { name: 'Farm Co', phone: '999', outstandingBalance: -5000 } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 201);
    assert.equal(saved.outstandingBalance, undefined);
  });

  it('returns 404 when deleting a missing supplier', async () => {
    Supplier.findById = async () => null;
    PurchaseOrder.countDocuments = async () => 0;
    const res = makeRes();
    await controller.deleteSupplier({ params: { id: new mongoose.Types.ObjectId().toString() } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 404);
  });
});
