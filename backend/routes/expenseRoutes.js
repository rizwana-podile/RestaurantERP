const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Accountant'), expenseController.getExpenses);
router.post('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Accountant'), expenseController.createExpense);
router.put('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Accountant'), expenseController.updateExpense);
router.delete('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Accountant'), expenseController.deleteExpense);

module.exports = router;