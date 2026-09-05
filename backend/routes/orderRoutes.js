const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, orderController.getOrders);
router.get('/:id', protect, orderController.getOrderById);
router.post('/', protect, orderController.createOrder);
router.put('/:id/status', protect, orderController.updateOrderStatus);
router.delete('/:id', protect, orderController.deleteOrder);

module.exports = router;