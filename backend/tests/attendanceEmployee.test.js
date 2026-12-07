const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const attendanceController = require('../controllers/attendanceController');
const employeeController = require('../controllers/employeeController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('RestaurantERP attendance and employee validation', () => {
  const origEmpFindById = Employee.findById;
  const origEmpDelete = Employee.findByIdAndDelete;
  const origAttFindOne = Attendance.findOne;

  afterEach(() => {
    Employee.findById = origEmpFindById;
    Employee.findByIdAndDelete = origEmpDelete;
    Attendance.findOne = origAttFindOne;
  });

  it('validates employee existence and status on checkIn and duplicate checkOut', async () => {
    const missingId = mockRes();
    await attendanceController.checkIn({ body: {} }, missingId, () => {});
    assert.equal(missingId.statusCode, 400);

    Employee.findById = async () => ({ _id: 'e-1', status: 'Terminated' });
    const termRes = mockRes();
    await attendanceController.checkIn({ body: { employeeId: 'e-1' } }, termRes, () => {});
    assert.equal(termRes.statusCode, 400);

    Attendance.findOne = async () => ({ _id: 'att-1', checkOutTime: '05:00 PM' });
    const dupOut = mockRes();
    await attendanceController.checkOut({ body: { employeeId: 'e-1' } }, dupOut, () => {});
    assert.equal(dupOut.statusCode, 400);
  });

  it('validates attendance status enum and negative working hours in markAttendance', async () => {
    const badStatus = mockRes();
    await attendanceController.markAttendance(
      { body: { employeeId: 'e-1', date: '2026-12-07', status: 'Vacation' } },
      badStatus,
      () => {}
    );
    assert.equal(badStatus.statusCode, 400);

    const negHours = mockRes();
    await attendanceController.markAttendance(
      { body: { employeeId: 'e-1', date: '2026-12-07', status: 'Present', workingHours: -2 } },
      negHours,
      () => {}
    );
    assert.equal(negHours.statusCode, 400);
  });

  it('validates employee salary and returns 404 when deleting missing employee', async () => {
    const negSalary = mockRes();
    await employeeController.createEmployee(
      { body: { name: 'Sam', email: 'sam@x.com', phone: '123', position: 'Chef', salary: -100 } },
      negSalary,
      () => {}
    );
    assert.equal(negSalary.statusCode, 400);

    Employee.findByIdAndDelete = async () => null;
    const delMissing = mockRes();
    await employeeController.deleteEmployee({ params: { id: 'missing-emp' } }, delMissing, () => {});
    assert.equal(delMissing.statusCode, 404);
  });
});
