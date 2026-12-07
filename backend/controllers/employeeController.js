const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const { logAudit } = require('../utils/auditLogger');

// GET /api/employees
exports.getEmployees = async (req, res, next) => {
  try {
    const { department, status, search } = req.query;
    const filter = {};
    if (department) filter.department = department;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const employees = await Employee.find(filter).sort({ name: 1 });
    res.status(200).json({ success: true, count: employees.length, data: employees });
  } catch (error) {
    next(error);
  }
};

// POST /api/employees
exports.createEmployee = async (req, res, next) => {
  try {
    const { name, email, phone, position, salary } = req.body;
    if (!name || !String(name).trim() || !email || !String(email).trim() || !phone || !String(phone).trim() || !position || !String(position).trim()) {
      return res.status(400).json({ success: false, message: 'Name, email, phone, and position are required.' });
    }
    const salaryNum = Number(salary);
    if (!Number.isFinite(salaryNum) || salaryNum < 0) {
      return res.status(400).json({ success: false, message: 'Salary must be a non-negative number.' });
    }

    const count = await Employee.countDocuments();
    const employeeId = `EMP-${String(count + 101).padStart(3, '0')}`;

    const employee = await Employee.create({
      ...req.body,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone).trim(),
      position: String(position).trim(),
      salary: salaryNum,
      employeeId
    });

    await logAudit({ req, action: 'EMPLOYEE_CREATE', entity: 'Employee', entityId: employee._id, details: { name: employee.name, employeeId } });
    res.status(201).json({ success: true, message: 'Employee added successfully.', data: employee });
  } catch (error) {
    next(error);
  }
};

// PUT /api/employees/:id
exports.updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found.' });
    res.status(200).json({ success: true, message: 'Employee updated.', data: employee });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/employees/:id
exports.deleteEmployee = async (req, res, next) => {
  try {
    const deleted = await Employee.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }
    await Attendance.deleteMany({ employeeId: req.params.id });
    res.status(200).json({ success: true, message: 'Employee and attendance records deleted.' });
  } catch (error) {
    next(error);
  }
};