const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: ['LOW_STOCK', 'EXPIRY', 'NEW_ORDER', 'NEW_RESERVATION', 'PAYMENT_PENDING', 'PURCHASE_RECEIVED', 'SYSTEM'],
    default: 'SYSTEM',
    required: true
  },
  isRead: { type: Boolean, default: false },
  link: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Notification', notificationSchema);