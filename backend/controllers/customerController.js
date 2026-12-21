const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const { logAudit } = require('../utils/auditLogger');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePagination = (rawPage, rawLimit, defaultLimit = 20, maxLimit = 100) => {
  const page = Number.isInteger(Number(rawPage)) && Number(rawPage) >= 1 ? Number(rawPage) : 1;
  const parsedLimit = Number(rawLimit);
  const limit = Number.isInteger(parsedLimit) && parsedLimit >= 1 ? Math.min(parsedLimit, maxLimit) : defaultLimit;
  return { page, limit, skip: (page - 1) * limit };
};

const pickAllowedFields = (body = {}) => {
  const allowed = ['name', 'phone', 'email', 'address', 'notes'];
  const payload = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      payload[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
  }
  return payload;
};

// GET /api/customers
exports.getCustomers = async (req, res, next) => {
  try {
    const { search } = req.query;
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);
    const filter = {};
    if (typeof search === 'string' && search.trim()) {
      const safe = escapeRegex(search.trim());
      filter.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { phone: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } }
      ];
    }

    const total = await Customer.countDocuments(filter);
    const customers = await Customer.find(filter)
      .sort({ totalSpend: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: customers.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: customers
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/customers/:id
exports.getCustomerById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
    }
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });

    const orders = await Order.find({ customerId: customer._id }).sort({ createdAt: -1 }).limit(10);
    res.status(200).json({ success: true, data: { customer, orders } });
  } catch (error) {
    next(error);
  }
};

// POST /api/customers
exports.createCustomer = async (req, res, next) => {
  try {
    const payload = pickAllowedFields(req.body);
    if (!payload.name || typeof payload.name !== 'string') {
      return res.status(400).json({ success: false, message: 'Customer name is required.' });
    }
    if (!payload.phone || typeof payload.phone !== 'string') {
      return res.status(400).json({ success: false, message: 'Customer phone number is required.' });
    }
    if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format.' });
    }

    const existing = await Customer.findOne({ phone: payload.phone });
    if (existing) {
      return res.status(409).json({ success: false, message: 'A customer with this phone number already exists.', data: existing });
    }

    const customer = await Customer.create(payload);
    await logAudit({ req, action: 'CUSTOMER_CREATE', entity: 'Customer', entityId: customer._id, details: { name: customer.name, phone: customer.phone } });
    res.status(201).json({ success: true, message: 'Customer created successfully.', data: customer });
  } catch (error) {
    next(error);
  }
};

// PUT /api/customers/:id
exports.updateCustomer = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
    }
    const payload = pickAllowedFields(req.body);
    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields provided for update.' });
    }
    if (payload.name !== undefined && !payload.name) {
      return res.status(400).json({ success: false, message: 'Customer name cannot be empty.' });
    }
    if (payload.phone !== undefined && !payload.phone) {
      return res.status(400).json({ success: false, message: 'Customer phone number cannot be empty.' });
    }
    if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format.' });
    }

    const customer = await Customer.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });
    res.status(200).json({ success: true, message: 'Customer updated.', data: customer });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/customers/:id
exports.deleteCustomer = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
    }
    const deleted = await Customer.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    res.status(200).json({ success: true, message: 'Customer deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
