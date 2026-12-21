const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Notification = require('../../models/Notification');
const controller = require('../../controllers/notificationController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('notificationController guards', () => {
  it('clamps limit and supports unreadOnly filter', async () => {
    let capturedFilter;
    let capturedLimit;
    Notification.find = (f) => {
      capturedFilter = f;
      return { sort: () => ({ limit: async (l) => { capturedLimit = l; return []; } }) };
    };
    Notification.countDocuments = async () => 0;

    const res = makeRes();
    await controller.getNotifications({ query: { limit: '500', unreadOnly: 'true' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(capturedFilter, { isRead: false });
    assert.equal(capturedLimit, 100);
  });

  it('rejects invalid ObjectId and returns 404 when notification is missing', async () => {
    const badRes = makeRes();
    await controller.markAsRead({ params: { id: 'bad-id' } }, badRes, (e) => { throw e; });
    assert.equal(badRes.statusCode, 400);

    Notification.findByIdAndUpdate = async () => null;
    const missingRes = makeRes();
    await controller.markAsRead({ params: { id: new mongoose.Types.ObjectId().toString() } }, missingRes, (e) => { throw e; });
    assert.equal(missingRes.statusCode, 404);
  });
});
