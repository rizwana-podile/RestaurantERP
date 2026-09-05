const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  name: { type: String, required: true, default: 'The Grand Spice Restaurant & Lounge' },
  logo: { type: String, default: '🍽️' },
  address: {
    street: { type: String, default: '100 Gourmet Boulevard' },
    city: { type: String, default: 'San Francisco' },
    state: { type: String, default: 'CA' },
    zip: { type: String, default: '94103' },
    country: { type: String, default: 'USA' }
  },
  phone: { type: String, default: '+1 (415) 890-2345' },
  email: { type: String, default: 'contact@grandspice.com' },
  gstNumber: { type: String, default: 'TAX-US-987654321' },
  currency: { type: String, default: '$' },
  taxPercentage: { type: Number, default: 5, min: 0 },
  openingTime: { type: String, default: '10:00 AM' },
  closingTime: { type: String, default: '11:00 PM' },
  invoicePrefix: { type: String, default: 'INV' },
  receiptFooterNote: { type: String, default: 'Thank you for dining with us! Please visit again.' }
}, { timestamps: true });

module.exports = mongoose.model('Restaurant', restaurantSchema);