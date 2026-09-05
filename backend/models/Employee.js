const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  position: { type: String, required: true },
  department: {
    type: String,
    enum: ['Kitchen', 'Service / Front Desk', 'Management', 'Inventory', 'Finance', 'Cleaning & Maintenance'],
    default: 'Service / Front Desk',
    required: true
  },
  salary: { type: Number, required: true, min: 0 },
  joiningDate: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ['Active', 'On Leave', 'Terminated'],
    default: 'Active'
  },
  userAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

module.exports = mongoose.model('Employee', employeeSchema);