const Restaurant = require('../models/Restaurant');
const { logAudit } = require('../utils/auditLogger');

// GET /api/restaurant
exports.getSettings = async (req, res, next) => {
  try {
    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
      restaurant = await Restaurant.create({
        name: 'The Grand Spice Restaurant & Lounge'
      });
    }
    res.status(200).json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};

// PUT /api/restaurant
exports.updateSettings = async (req, res, next) => {
  try {
    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
      restaurant = new Restaurant(req.body);
    } else {
      Object.assign(restaurant, req.body);
    }
    await restaurant.save();

    await logAudit({
      req,
      action: 'RESTAURANT_SETTINGS_UPDATE',
      entity: 'Restaurant',
      entityId: restaurant._id,
      details: { name: restaurant.name, currency: restaurant.currency }
    });

    res.status(200).json({
      success: true,
      message: 'Restaurant configuration updated successfully.',
      data: restaurant
    });
  } catch (error) {
    next(error);
  }
};