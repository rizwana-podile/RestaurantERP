const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/sales', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Accountant'), reportController.getSalesReport);
router.get('/products', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Accountant', 'Chef'), reportController.getProductReport);
router.get('/inventory', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Accountant', 'Inventory Manager'), reportController.getInventoryReport);
router.get('/profit-loss', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Accountant'), reportController.getProfitLossReport);

module.exports = router;