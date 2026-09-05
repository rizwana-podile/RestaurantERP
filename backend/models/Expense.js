const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['Rent', 'Electricity', 'Water', 'Salaries', 'Maintenance', 'Raw materials', 'Transportation', 'Marketing', 'Other'],
    required: true
  },
  amount: { type: Number, required: true, min: 0 },
  date: { type: Date, default: Date.now },
  paymentMethod: {
    type: String,
    enum: ['Cash', 'Bank Transfer', 'Cheque', 'Card', 'UPI'],
    default: 'Bank Transfer'
  },
  referenceNumber: { type: String, default: '' },
  notes: { type: String, default: '' },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

module.exports = mongoose.model('Expense', expenseSchema);