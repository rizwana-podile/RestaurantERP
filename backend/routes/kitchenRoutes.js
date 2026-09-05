const express = require('express');
const router = express.Router();
const kitchenController = require('../controllers/kitchenController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/orders', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Chef'), kitchenController.getKitchenOrders);
router.put('/orders/:id/status', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'Chef'), kitchenController.updateKitchenStatus);

module.exports = router;