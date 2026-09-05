const Expense = require('../models/Expense');
const { logAudit } = require('../utils/auditLogger');

// GET /api/expenses
exports.getExpenses = async (req, res, next) => {
  try {
    const { category, paymentMethod, startDate, endDate, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) {
        const e = new Date(endDate);
        e.setHours(23, 59, 59, 999);
        filter.date.$lte = e;
      }
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { referenceNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Expense.countDocuments(filter);
    const expenses = await Expense.find(filter)
      .populate('recordedBy', 'name')
      .sort({ date: -1 })
      .skip(skip)
      .limit(Number(limit));

    // Summary calculation
    const allMatching = await Expense.find(filter);
    const totalAmount = allMatching.reduce((acc, e) => acc + (e.amount || 0), 0);

    res.status(200).json({
      success: true,
      count: expenses.length,
      total,
      totalAmount: Math.round(totalAmount * 100) / 100,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      data: expenses
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/expenses
exports.createExpense = async (req, res, next) => {
  try {
    const expense = await Expense.create({
      ...req.body,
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
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found.' });
    res.status(200).json({ success: true, message: 'Expense updated.', data: expense });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/expenses/:id
exports.deleteExpense = async (req, res, next) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Expense deleted successfully.' });
  } catch (error) {
    next(error);
  }
};