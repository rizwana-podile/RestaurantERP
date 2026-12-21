const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const Restaurant = require('../../models/Restaurant');
const auditLogger = require('../../utils/auditLogger');
const controller = require('../../controllers/restaurantController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('restaurantController settings validation', () => {
  beforeEach(() => {
    auditLogger.logAudit = async () => {};
  });

  it('rejects out-of-range taxPercentage and empty name', async () => {
    const res1 = makeRes();
    await controller.updateSettings({ body: { taxPercentage: 150 } }, res1, (e) => { throw e; });
    assert.equal(res1.statusCode, 400);

    const res2 = makeRes();
    await controller.updateSettings({ body: { name: '   ' } }, res2, (e) => { throw e; });
    assert.equal(res2.statusCode, 400);
  });

  it('merges address fields safely and strips unknown properties', async () => {
    const doc = { _id: '1', name: 'Old', address: { street: '1 Main', city: 'SF' }, save: async () => {} };
    Restaurant.findOne = async () => doc;

    const res = makeRes();
    await controller.updateSettings({ body: { name: 'New', address: { city: 'NYC' }, __proto__: {}, evilField: true } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(doc.name, 'New');
    assert.equal(doc.address.street, '1 Main');
    assert.equal(doc.address.city, 'NYC');
    assert.equal(doc.evilField, undefined);
  });
});
