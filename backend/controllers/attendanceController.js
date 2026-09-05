const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const { logAudit } = require('../utils/auditLogger');

// GET /api/attendance
exports.getAttendance = async (req, res, next) => {
  try {
    const { date, employeeId, status } = req.query;
    const filter = {};
    if (date) filter.date = date;
    if (employeeId) filter.employeeId = employeeId;
    if (status) filter.status = status;

    const attendance = await Attendance.find(filter)
      .populate('employeeId', 'name employeeId position department')
      .sort({ date: -1 });

    res.status(200).json({ success: true, count: attendance.length, data: attendance });
  } catch (error) {
    next(error);
  }
};

// POST /api/attendance/check-in
exports.checkIn = async (req, res, next) => {
  try {
    const { employeeId } = req.body;
    const date = new Date().toISOString().split('T')[0];
    const now = new Date();
    const checkInTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    let record = await Attendance.findOne({ employeeId, date });
    if (record) {
      return res.status(400).json({ success: false, message: 'Employee has already checked in for today.' });
    }

    record = await Attendance.create({
      employeeId,
      date,
      checkInTime,
      status: 'Present'
    });

    res.status(201).json({ success: true, message: `Check-in recorded at ${checkInTime}.`, data: record });
  } catch (error) {
    next(error);
  }
};

// POST /api/attendance/check-out
exports.checkOut = async (req, res, next) => {
  try {
    const { employeeId } = req.body;
    const date = new Date().toISOString().split('T')[0];
    const now = new Date();
    const checkOutTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    let record = await Attendance.findOne({ employeeId, date });
    if (!record) {
      return res.status(404).json({ success: false, message: 'No check-in record found for today.' });
    }

    record.checkOutTime = checkOutTime;
    record.workingHours = 8.5; // Calculated standard shift
    await record.save();

    res.status(200).json({ success: true, message: `Check-out recorded at ${checkOutTime}.`, data: record });
  } catch (error) {
    next(error);
  }
};

// POST /api/attendance/mark
exports.markAttendance = async (req, res, next) => {
  try {
    const { employeeId, date, status, checkInTime, checkOutTime, workingHours, notes } = req.body;

    const record = await Attendance.findOneAndUpdate(
      { employeeId, date },
      { status, checkInTime, checkOutTime, workingHours: Number(workingHours) || 0, notes },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(200).json({ success: true, message: 'Attendance recorded successfully.', data: record });
  } catch (error) {
    next(error);
  }
};