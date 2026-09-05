const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema({
  menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true, unique: true },
  ingredients: [{
    ingredientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
    quantity: { type: Number, required: true, min: 0.001 },
    unit: { type: String, required: true }
  }],
  preparationInstructions: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Recipe', recipeSchema);