const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.post('/pay', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Cashier', 'Accountant'), billingController.processPayment);
router.get('/payments', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Cashier', 'Accountant'), billingController.getPayments);
router.get('/invoice/:invoiceNumber', protect, billingController.getInvoice);

module.exports = router;