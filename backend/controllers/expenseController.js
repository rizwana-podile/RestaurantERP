const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const { logAudit } = require('../utils/auditLogger');

const ALLOWED_CATEGORIES = ['Rent', 'Electricity', 'Water', 'Salaries', 'Maintenance', 'Raw materials', 'Transportation', 'Marketing', 'Other'];
const ALLOWED_PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Cheque', 'Card', 'UPI'];
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePagination = (rawPage, rawLimit, defaultLimit = 20, maxLimit = 100) => {
  const page = Number.isInteger(Number(rawPage)) && Number(rawPage) >= 1 ? Number(rawPage) : 1;
  const parsedLimit = Number(rawLimit);
  const limit = Number.isInteger(parsedLimit) && parsedLimit >= 1 ? Math.min(parsedLimit, maxLimit) : defaultLimit;
  return { page, limit, skip: (page - 1) * limit };
};

const pickAllowedFields = (body = {}) => {
  const allowed = ['title', 'category', 'amount', 'date', 'paymentMethod', 'referenceNumber', 'notes'];
  const payload = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      payload[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
  }
  return payload;
};

// GET /api/expenses
exports.getExpenses = async (req, res, next) => {
  try {
    const { category, paymentMethod, startDate, endDate, search } = req.query;
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);
    const filter = {};

    if (category) {
      if (!ALLOWED_CATEGORIES.includes(category)) {
        return res.status(400).json({ success: false, message: 'Invalid expense category.' });
      }
      filter.category = category;
    }
    if (paymentMethod) {
      if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
        return res.status(400).json({ success: false, message: 'Invalid payment method.' });
      }
      filter.paymentMethod = paymentMethod;
    }
    if (startDate || endDate) {
      filter.date = {};
      let startObj = null;
      let endObj = null;
      if (startDate) {
        startObj = new Date(startDate);
        if (Number.isNaN(startObj.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid startDate.' });
        }
        filter.date.$gte = startObj;
      }
      if (endDate) {
        endObj = new Date(endDate);
        if (Number.isNaN(endObj.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid endDate.' });
        }
        endObj.setHours(23, 59, 59, 999);
        filter.date.$lte = endObj;
      }
      if (startObj && endObj && startObj > endObj) {
        return res.status(400).json({ success: false, message: 'startDate cannot be after endDate.' });
      }
    }
    if (typeof search === 'string' && search.trim()) {
      const safe = escapeRegex(search.trim());
      filter.$or = [
        { title: { $regex: safe, $options: 'i' } },
        { referenceNumber: { $regex: safe, $options: 'i' } }
      ];
    }

    const total = await Expense.countDocuments(filter);
    const expenses = await Expense.find(filter)
      .populate('recordedBy', 'name')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);

    // Summary calculation guarding non-finite values
    const allMatching = await Expense.find(filter);
    const totalAmount = allMatching.reduce((acc, e) => acc + (Number.isFinite(e.amount) ? e.amount : 0), 0);

    res.status(200).json({
      success: true,
      count: expenses.length,
      total,
      totalAmount: Math.round(totalAmount * 100) / 100,
      page,
      totalPages: Math.ceil(total / limit),
      data: expenses
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/expenses
exports.createExpense = async (req, res, next) => {
  try {
    const payload = pickAllowedFields(req.body);
    if (!payload.title) {
      return res.status(400).json({ success: false, message: 'Expense title is required.' });
    }
    if (!ALLOWED_CATEGORIES.includes(payload.category)) {
      return res.status(400).json({ success: false, message: 'Valid expense category is required.' });
    }
    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      return res.status(400).json({ success: false, message: 'Expense amount must be a non-negative finite number.' });
    }
    payload.amount = amount;
    if (payload.paymentMethod !== undefined && !ALLOWED_PAYMENT_METHODS.includes(payload.paymentMethod)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method.' });
    }
    if (payload.date !== undefined) {
      const parsedDate = new Date(payload.date);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid expense date.' });
      }
      payload.date = parsedDate;
    }

    const expense = await Expense.create({
      ...payload,
      recordedBy: req.user ? req.user._id : null
    });

    await logAudit({
      req,
      action: 'EXPENSE_CREATE',
      entity: 'Expense',
      entityId: expense._id,
      details: { title: expense.title, amount: expense.amount, category: expense.category }
    });

    res.status(201).json({ success: true, message: 'Expense recorded successfully.', data: expense });
  } catch (error) {
    next(error);
  }
};

// PUT /api/expenses/:id
exports.updateExpense = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid expense ID.' });
    }
    const payload = pickAllowedFields(req.body);
    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields provided for update.' });
    }
    if (payload.amount !== undefined) {
      const amount = Number(payload.amount);
      if (!Number.isFinite(amount) || amount < 0) {
        return res.status(400).json({ success: false, message: 'Expense amount must be a non-negative finite number.' });
      }
      payload.amount = amount;
    }
    if (payload.category !== undefined && !ALLOWED_CATEGORIES.includes(payload.category)) {
      return res.status(400).json({ success: false, message: 'Invalid expense category.' });
    }
    if (payload.paymentMethod !== undefined && !ALLOWED_PAYMENT_METHODS.includes(payload.paymentMethod)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method.' });
    }

    const expense = await Expense.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found.' });
    res.status(200).json({ success: true, message: 'Expense updated.', data: expense });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/expenses/:id
exports.deleteExpense = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid expense ID.' });
    }
    const deleted = await Expense.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Expense not found.' });
    res.status(200).json({ success: true, message: 'Expense deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
