const mongoose = require('mongoose');

const inventoryTransactionSchema = new mongoose.Schema({
  ingredientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  transactionType: {
    type: String,
    enum: ['STOCK_IN', 'STOCK_OUT', 'ORDER_RECIPE_CONSUMPTION', 'PURCHASE_RECEIPT', 'WASTAGE_SPOILAGE', 'ADJUSTMENT'],
    required: true
  },
  quantity: { type: Number, required: true },
  unit: { type: String, required: true },
  previousStock: { type: Number, required: true },
  newStock: { type: Number, required: true },
  referenceId: { type: String, default: '' },
  referenceType: { type: String, enum: ['Order', 'PurchaseOrder', 'ManualAdjustment', ''], default: '' },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  notes: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('InventoryTransaction', inventoryTransactionSchema);