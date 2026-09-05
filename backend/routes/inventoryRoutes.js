const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager', 'Chef', 'Accountant'), inventoryController.getInventory);
router.post('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager'), inventoryController.createIngredient);
router.put('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager'), inventoryController.updateIngredient);
router.post('/:id/adjust', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager', 'Chef'), inventoryController.adjustStock);
router.get('/:id/transactions', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager'), inventoryController.getIngredientTransactions);
router.delete('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager'), inventoryController.deleteIngredient);

module.exports = router;