const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
  tableNumber: { type: String, required: true, unique: true, trim: true, maxlength: 32 },
  section: {
    type: String,
    enum: ['Main Hall', 'Terrace', 'VIP Lounge', 'Bar & Lounge'],
    default: 'Main Hall',
    required: true
  },
  capacity: { type: Number, required: true, min: 1, max: 50, default: 4 },
  status: {
    type: String,
    enum: ['Available', 'Occupied', 'Reserved', 'Cleaning', 'Maintenance'],
    default: 'Available',
    required: true
  },
  currentOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
  notes: { type: String, default: '', trim: true, maxlength: 500 }
}, { timestamps: true });

module.exports = mongoose.model('Table', tableSchema);
