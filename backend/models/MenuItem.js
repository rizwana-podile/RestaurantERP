const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuCategory', required: true },
  description: { type: String, default: '', maxlength: 1000 },
  price: { type: Number, required: true, min: 0 },
  taxPercentage: { type: Number, default: 5, min: 0, max: 100 },
  isVegetarian: { type: Boolean, default: false },
  preparationTime: { type: Number, default: 15, min: 1, max: 480 },
  isAvailable: { type: Boolean, default: true },
  imageUrl: { type: String, default: '' },
  spicyLevel: { type: String, enum: ['Mild', 'Medium', 'Hot', 'Extra Hot'], default: 'Medium' },
  customizations: [{
    name: { type: String, required: true, trim: true },
    options: [{
      label: { type: String, required: true, trim: true },
      extraPrice: { type: Number, default: 0, min: 0 }
    }]
  }]
}, { timestamps: true });

module.exports = mongoose.model('MenuItem', menuItemSchema);
