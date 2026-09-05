const express = require('express');
const router = express.Router();
const restaurantController = require('../controllers/restaurantController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/', restaurantController.getSettings);
router.put('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), restaurantController.updateSettings);

module.exports = router;