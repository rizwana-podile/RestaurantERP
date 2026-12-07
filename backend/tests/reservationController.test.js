const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const reservationController = require('../controllers/reservationController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('RestaurantERP reservationController validation', () => {
  const origTableFindById = Table.findById;
  const origResFindById = Reservation.findById;

  afterEach(() => {
    Table.findById = origTableFindById;
    Reservation.findById = origResFindById;
  });

  it('requires mandatory fields, positive guestCount, and table capacity check in createReservation', async () => {
    const missingRes = mockRes();
    await reservationController.createReservation({ body: { customerName: 'Alice' } }, missingRes, () => {});
    assert.equal(missingRes.statusCode, 400);

    Table.findById = async () => ({ _id: 't-1', tableNumber: 'T-01', capacity: 4 });
    const overCap = mockRes();
    await reservationController.createReservation(
      {
        body: {
          customerName: 'Alice',
          customerPhone: '123456',
          guestCount: 8,
          tableId: 't-1',
          reservationDate: '2026-12-10',
          timeSlot: '19:00'
        }
      },
      overCap,
      () => {}
    );
    assert.equal(overCap.statusCode, 400);
    assert.match(overCap.body.message, /capacity/i);
  });

  it('rejects invalid status and prevents immutable field overwrites in updateReservation', async () => {
    const badStatus = mockRes();
    await reservationController.updateReservation(
      { params: { id: 'r-1' }, body: { status: 'Invalid' } },
      badStatus,
      () => {}
    );
    assert.equal(badStatus.statusCode, 400);

    const record = {
      _id: 'r-1',
      reservationNumber: 'RES-2026-0001',
      status: 'Confirmed',
      tableId: 't-1',
      save: async () => {}
    };
    Reservation.findById = async () => record;

    const res = mockRes();
    await reservationController.updateReservation(
      { params: { id: 'r-1' }, body: { reservationNumber: 'HACKED', specialRequests: 'Window seat' } },
      res,
      () => {}
    );
    assert.equal(res.statusCode, 200);
    assert.equal(record.reservationNumber, 'RES-2026-0001');
    assert.equal(record.specialRequests, 'Window seat');
  });
});
