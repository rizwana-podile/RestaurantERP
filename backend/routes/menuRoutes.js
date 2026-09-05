const express = require('express');
const router = express.Router();
const menuController = require('../controllers/menuController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// Categories
router.get('/categories', menuController.getCategories);
router.post('/categories', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), menuController.createCategory);
router.put('/categories/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), menuController.updateCategory);
router.delete('/categories/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), menuController.deleteCategory);

// Menu Items
router.get('/items', menuController.getMenuItems);
router.post('/items', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Chef'), menuController.createMenuItem);
router.put('/items/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Chef'), menuController.updateMenuItem);
router.patch('/items/:id/availability', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Chef'), menuController.toggleAvailability);
router.delete('/items/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), menuController.deleteMenuItem);

module.exports = router;