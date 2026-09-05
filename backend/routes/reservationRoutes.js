const express = require('express');
const router = express.Router();
const reservationController = require('../controllers/reservationController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, reservationController.getReservations);
router.post('/', protect, reservationController.createReservation);
router.put('/:id', protect, reservationController.updateReservation);
router.delete('/:id', protect, reservationController.deleteReservation);

module.exports = router;