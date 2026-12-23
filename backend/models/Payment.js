const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  invoiceNumber: { type: String, required: true, unique: true, trim: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  cashierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  customerName: { type: String, default: 'Guest', trim: true },
  subtotal: { type: Number, required: true, min: 0 },
  discountAmount: { type: Number, default: 0, min: 0 },
  taxAmount: { type: Number, default: 0, min: 0 },
  grandTotal: { type: Number, required: true, min: 0 },
  paymentMethod: {
    type: String,
    enum: ['Cash', 'Card', 'UPI', 'Split'],
    default: 'Cash',
    required: true
  },
  splitDetails: {
    cashAmount: { type: Number, default: 0, min: 0 },
    cardAmount: { type: Number, default: 0, min: 0 },
    upiAmount: { type: Number, default: 0, min: 0 }
  },
  paymentStatus: {
    type: String,
    enum: ['Pending', 'Paid', 'Partially Paid', 'Refunded'],
    default: 'Paid',
    required: true
  },
  notes: { type: String, default: '', maxlength: 500 }
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
