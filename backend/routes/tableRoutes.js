const express = require('express');
const router = express.Router();
const tableController = require('../controllers/tableController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/', protect, tableController.getAllTables);
router.post('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), tableController.createTable);
router.put('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), tableController.updateTable);
router.put('/:id/status', protect, tableController.updateTableStatus);
router.delete('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), tableController.deleteTable);

module.exports = router;