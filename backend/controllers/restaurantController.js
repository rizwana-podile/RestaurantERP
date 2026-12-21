const Restaurant = require('../models/Restaurant');
const { logAudit } = require('../utils/auditLogger');

const TOP_LEVEL_FIELDS = ['name', 'logo', 'phone', 'email', 'gstNumber', 'currency', 'taxPercentage', 'openingTime', 'closingTime', 'invoicePrefix', 'receiptFooterNote'];
const ADDRESS_FIELDS = ['street', 'city', 'state', 'zip', 'country'];

const sanitizeSettings = (body = {}) => {
  const payload = {};
  for (const key of TOP_LEVEL_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      payload[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
  }
  if (body.address && typeof body.address === 'object' && !Array.isArray(body.address)) {
    const address = {};
    for (const key of ADDRESS_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body.address, key) && typeof body.address[key] === 'string') {
        address[key] = body.address[key].trim();
      }
    }
    if (Object.keys(address).length > 0) payload.address = address;
  }
  return payload;
};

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
    const payload = sanitizeSettings(req.body);
    if (payload.name !== undefined && !payload.name) {
      return res.status(400).json({ success: false, message: 'Restaurant name cannot be empty.' });
    }
    if (payload.taxPercentage !== undefined) {
      const tax = Number(payload.taxPercentage);
      if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
        return res.status(400).json({ success: false, message: 'Tax percentage must be between 0 and 100.' });
      }
      payload.taxPercentage = tax;
    }
    if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      return res.status(400).json({ success: false, message: 'Invalid email address.' });
    }

    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
      restaurant = new Restaurant(payload);
    } else {
      const { address, ...rest } = payload;
      Object.assign(restaurant, rest);
      if (address) {
        restaurant.address = { ...(restaurant.address?.toObject ? restaurant.address.toObject() : restaurant.address), ...address };
      }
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
