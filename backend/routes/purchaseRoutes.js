const express = require('express');
const router = express.Router();
const purchaseController = require('../controllers/purchaseController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager', 'Accountant'), purchaseController.getPurchaseOrders);
router.post('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager'), purchaseController.createPurchaseOrder);
router.put('/:id/receive', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager'), purchaseController.receivePurchaseOrder);
router.put('/:id/status', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager'), purchaseController.updateStatus);

module.exports = router;