const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  reservationNumber: { type: String, required: true, unique: true },
  customerName: { type: String, required: true, trim: true },
  customerPhone: { type: String, required: true, trim: true },
  customerEmail: { type: String, trim: true, default: '' },
  guestCount: { type: Number, required: true, min: 1, default: 2 },
  tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', required: true },
  reservationDate: { type: String, required: true },
  timeSlot: { type: String, required: true },
  specialRequests: { type: String, default: '' },
  status: {
    type: String,
    enum: ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled', 'No-show'],
    default: 'Confirmed',
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Reservation', reservationSchema);