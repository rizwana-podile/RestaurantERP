const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');
const { logAudit } = require('../utils/auditLogger');

// GET /api/recipes
exports.getRecipes = async (req, res, next) => {
  try {
    const recipes = await Recipe.find()
      .populate('menuItemId', 'name price isVegetarian imageUrl')
      .populate('ingredients.ingredientId', 'name sku unit currentStock unitCost');

    res.status(200).json({ success: true, count: recipes.length, data: recipes });
  } catch (error) {
    next(error);
  }
};

// GET /api/recipes/menu-item/:menuItemId
exports.getRecipeByMenuItem = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.menuItemId)) {
      return res.status(400).json({ success: false, message: 'Invalid menu item ID.' });
    }
    const recipe = await Recipe.findOne({ menuItemId: req.params.menuItemId })
      .populate('menuItemId', 'name price')
      .populate('ingredients.ingredientId', 'name sku unit currentStock');

    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found for this menu item.' });
    }

    res.status(200).json({ success: true, data: recipe });
  } catch (error) {
    next(error);
  }
};

// POST /api/recipes
exports.createOrUpdateRecipe = async (req, res, next) => {
  try {
    const { menuItemId, ingredients, preparationInstructions } = req.body || {};

    if (!menuItemId || !mongoose.Types.ObjectId.isValid(menuItemId)) {
      return res.status(400).json({ success: false, message: 'Valid menuItemId is required.' });
    }
    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(400).json({ success: false, message: 'Ingredients must be a non-empty array.' });
    }

    const sanitizedIngredients = [];
    for (const entry of ingredients) {
      if (!entry || !mongoose.Types.ObjectId.isValid(entry.ingredientId)) {
        return res.status(400).json({ success: false, message: 'Each ingredient must have a valid ingredientId.' });
      }
      const quantity = Number(entry.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return res.status(400).json({ success: false, message: 'Each ingredient quantity must be a positive finite number.' });
      }
      if (typeof entry.unit !== 'string' || !entry.unit.trim()) {
        return res.status(400).json({ success: false, message: 'Each ingredient must specify a unit.' });
      }
      sanitizedIngredients.push({
        ingredientId: entry.ingredientId,
        quantity,
        unit: entry.unit.trim()
      });
    }

    const safeInstructions = typeof preparationInstructions === 'string' ? preparationInstructions.trim() : '';

    let recipe = await Recipe.findOne({ menuItemId });
    if (recipe) {
      recipe.ingredients = sanitizedIngredients;
      recipe.preparationInstructions = safeInstructions;
      await recipe.save();
    } else {
      recipe = await Recipe.create({
        menuItemId,
        ingredients: sanitizedIngredients,
        preparationInstructions: safeInstructions
      });
    }

    await logAudit({
      req,
      action: 'RECIPE_CONFIGURE',
      entity: 'Recipe',
      entityId: recipe._id,
      details: { menuItemId, ingredientCount: sanitizedIngredients.length }
    });

    res.status(200).json({ success: true, message: 'Recipe saved successfully.', data: recipe });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/recipes/:id
exports.deleteRecipe = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid recipe ID.' });
    }
    const deleted = await Recipe.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Recipe not found.' });
    }
    res.status(200).json({ success: true, message: 'Recipe removed successfully.' });
  } catch (error) {
    next(error);
  }
};
