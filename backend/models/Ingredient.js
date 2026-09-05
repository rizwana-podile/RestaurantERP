const mongoose = require('mongoose');

const ingredientSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
  category: {
    type: String,
    enum: ['Dairy', 'Meat & Poultry', 'Vegetables', 'Grains & Flour', 'Spices & Seasoning', 'Oils & Sauces', 'Beverages & Syrups', 'Packaging'],
    default: 'Vegetables',
    required: true
  },
  unit: {
    type: String,
    enum: ['kg', 'g', 'l', 'ml', 'pcs'],
    default: 'kg',
    required: true
  },
  currentStock: { type: Number, required: true, min: 0, default: 0 },
  minStockLevel: { type: Number, required: true, default: 5 },
  maxStockLevel: { type: Number, default: 100 },
  unitCost: { type: Number, required: true, min: 0, default: 1 },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
  batchNumber: { type: String, default: '' },
  expiryDate: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Ingredient', ingredientSchema);