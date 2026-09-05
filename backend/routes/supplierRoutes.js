const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager', 'Accountant'), supplierController.getSuppliers);
router.post('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager'), supplierController.createSupplier);
router.put('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager'), supplierController.updateSupplier);
router.delete('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Inventory Manager'), supplierController.deleteSupplier);

module.exports = router;