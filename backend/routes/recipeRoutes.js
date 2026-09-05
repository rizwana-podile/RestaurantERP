const express = require('express');
const router = express.Router();
const recipeController = require('../controllers/recipeController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/', protect, recipeController.getRecipes);
router.get('/menu-item/:menuItemId', protect, recipeController.getRecipeByMenuItem);
router.post('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Chef', 'Inventory Manager'), recipeController.createOrUpdateRecipe);
router.delete('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Chef'), recipeController.deleteRecipe);

module.exports = router;