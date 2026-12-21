const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const AuditLog = require('../../models/AuditLog');
const controller = require('../../controllers/auditLogController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('auditLogController guards', () => {
  it('escapes regex metacharacters and clamps pagination bounds', async () => {
    let capturedFilter;
    let capturedLimit;
    let capturedSkip;
    AuditLog.countDocuments = async (f) => { capturedFilter = f; return 0; };
    AuditLog.find = () => ({
      sort: () => ({
        skip: (s) => { capturedSkip = s; return {
          limit: async (l) => { capturedLimit = l; return []; }
        }; }
      })
    });

    const res = makeRes();
    await controller.getAuditLogs({ query: { search: 'ORDER_(1).*', page: 0, limit: 10000 } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(capturedFilter.$or[1].action.$regex, 'ORDER_\\(1\\)\\.\\*');
    assert.equal(capturedSkip, 0);
    assert.equal(capturedLimit, 100);
  });

  it('rejects invalid or inverted date range', async () => {
    const res1 = makeRes();
    await controller.getAuditLogs({ query: { startDate: 'not-a-date' } }, res1, (e) => { throw e; });
    assert.equal(res1.statusCode, 400);

    const res2 = makeRes();
    await controller.getAuditLogs({ query: { startDate: '2026-12-20', endDate: '2026-12-01' } }, res2, (e) => { throw e; });
    assert.equal(res2.statusCode, 400);
  });
});
