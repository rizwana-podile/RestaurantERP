const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Customer = require('../../models/Customer');
const auditLogger = require('../../utils/auditLogger');
const controller = require('../../controllers/customerController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('customerController validation and guards', () => {
  beforeEach(() => {
    auditLogger.logAudit = async () => {};
  });

  it('escapes regex metacharacters and clamps pagination in getCustomers', async () => {
    let capturedFilter;
    let capturedSkip;
    let capturedLimit;
    Customer.countDocuments = async (f) => { capturedFilter = f; return 1; };
    Customer.find = () => ({
      sort: () => ({
        skip: (s) => { capturedSkip = s; return {
          limit: async (l) => { capturedLimit = l; return [{ name: 'A' }]; }
        }; }
      })
    });

    const res = makeRes();
    await controller.getCustomers({ query: { search: 'a(b)+c*?', page: '-2', limit: '9999' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(capturedFilter.$or[0].name.$regex, 'a\\(b\\)\\+c\\*\\?');
    assert.equal(capturedSkip, 0);
    assert.equal(capturedLimit, 100);
    assert.equal(res.body.page, 1);
  });

  it('rejects missing phone without throwing TypeError in createCustomer', async () => {
    const res = makeRes();
    await controller.createCustomer({ body: { name: 'Jane Doe' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /phone/i);
  });

  it('strips non-allowlisted fields like totalSpend on createCustomer', async () => {
    let createdPayload;
    Customer.findOne = async () => null;
    Customer.create = async (p) => { createdPayload = p; return { _id: '1', ...p }; };
    const res = makeRes();
    await controller.createCustomer({ body: { name: 'Jane', phone: '5551234', totalSpend: 99999, totalVisits: 50 } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 201);
    assert.equal(createdPayload.totalSpend, undefined);
    assert.equal(createdPayload.totalVisits, undefined);
  });

  it('returns 404 when deleting a nonexistent customer', async () => {
    Customer.findByIdAndDelete = async () => null;
    const res = makeRes();
    await controller.deleteCustomer({ params: { id: new mongoose.Types.ObjectId().toString() } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 404);
  });
});
