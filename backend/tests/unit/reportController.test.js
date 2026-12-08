const test = require('node:test');
const assert = require('node:assert/strict');
const reportController = require('../../controllers/reportController');

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
}

test('parseDateRange rejects partial, invalid, or inverted date ranges', () => {
  assert.ok(reportController._helpers.parseDateRange('2026-12-01', undefined).error);
  assert.ok(reportController._helpers.parseDateRange('not-a-date', '2026-12-05').error);
  assert.ok(reportController._helpers.parseDateRange('2026-12-10', '2026-12-01').error);

  const ok = reportController._helpers.parseDateRange('2026-12-01', '2026-12-07');
  assert.equal(ok.error, null);
  assert.ok(ok.start <= ok.end);
});

test('getSalesReport returns 400 for invalid or inverted date range', async () => {
  const resBad = createRes();
  await reportController.getSalesReport(
    { query: { startDate: '2026-12-10', endDate: '2026-12-01' } },
    resBad,
    (err) => { throw err; }
  );
  assert.equal(resBad.statusCode, 400);
  assert.equal(resBad.body.success, false);
});

test('getProfitLossReport returns 400 on malformed dates', async () => {
  const resBad = createRes();
  await reportController.getProfitLossReport(
    { query: { startDate: 'invalid', endDate: '2026-12-08' } },
    resBad,
    (err) => { throw err; }
  );
  assert.equal(resBad.statusCode, 400);
});

test('finiteNumber guards NaN and undefined inputs', () => {
  assert.equal(reportController._helpers.finiteNumber(undefined), 0);
  assert.equal(reportController._helpers.finiteNumber('not-num'), 0);
  assert.equal(reportController._helpers.finiteNumber('42.5'), 42.5);
});
