const Customer = require('../models/Customer');
const Order = require('../models/Order');
const { logAudit } = require('../utils/auditLogger');

// GET /api/customers
exports.getCustomers = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Customer.countDocuments(filter);
    const customers = await Customer.find(filter)
      .sort({ totalSpend: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: customers.length,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      data: customers
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/customers/:id
exports.getCustomerById = async (req, res, next) => {
  try {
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
    const existing = await Customer.findOne({ phone: req.body.phone.trim() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'A customer with this phone number already exists.', data: existing });
    }

    const customer = await Customer.create(req.body);
    await logAudit({ req, action: 'CUSTOMER_CREATE', entity: 'Customer', entityId: customer._id, details: { name: customer.name, phone: customer.phone } });
    res.status(201).json({ success: true, message: 'Customer created successfully.', data: customer });
  } catch (error) {
    next(error);
  }
};

// PUT /api/customers/:id
exports.updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });
    res.status(200).json({ success: true, message: 'Customer updated.', data: customer });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/customers/:id
exports.deleteCustomer = async (req, res, next) => {
  try {
    await Customer.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Customer deleted successfully.' });
  } catch (error) {
    next(error);
  }
};