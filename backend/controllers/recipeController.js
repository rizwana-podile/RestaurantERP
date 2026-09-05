const Recipe = require('../models/Recipe');
const MenuItem = require('../models/MenuItem');
const Ingredient = require('../models/Ingredient');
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
    const recipe = await Recipe.findOne({ menuItemId: req.params.menuItemId })
      .populate('menuItemId', 'name price')
      .populate('ingredients.ingredientId', 'name sku unit currentStock');

    res.status(200).json({ success: true, data: recipe });
  } catch (error) {
    next(error);
  }
};

// POST /api/recipes
exports.createOrUpdateRecipe = async (req, res, next) => {
  try {
    const { menuItemId, ingredients, preparationInstructions } = req.body;

    let recipe = await Recipe.findOne({ menuItemId });
    if (recipe) {
      recipe.ingredients = ingredients;
      recipe.preparationInstructions = preparationInstructions || '';
      await recipe.save();
    } else {
      recipe = await Recipe.create({
        menuItemId,
        ingredients,
        preparationInstructions
      });
    }

    await logAudit({
      req,
      action: 'RECIPE_CONFIGURE',
      entity: 'Recipe',
      entityId: recipe._id,
      details: { menuItemId, ingredientCount: ingredients.length }
    });

    res.status(200).json({ success: true, message: 'Recipe saved successfully.', data: recipe });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/recipes/:id
exports.deleteRecipe = async (req, res, next) => {
  try {
    await Recipe.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Recipe removed successfully.' });
  } catch (error) {
    next(error);
  }
};