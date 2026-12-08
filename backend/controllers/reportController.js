const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Ingredient = require('../models/Ingredient');

function parseDateRange(startDate, endDate) {
  if ((startDate && !endDate) || (!startDate && endDate)) {
    return { error: 'Both startDate and endDate must be provided together.' };
  }
  if (!startDate && !endDate) {
    return { start: null, end: null, error: null };
  }
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { error: 'Invalid startDate or endDate format.' };
  }
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);
  if (start > end) {
    return { error: 'startDate cannot be after endDate.' };
  }
  return { start, end, error: null };
}

function finiteNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

// GET /api/reports/sales
exports.getSalesReport = async (req, res, next) => {
  try {
    const { period = 'daily', startDate, endDate } = req.query;
    const filter = { paymentStatus: 'Paid' };

    let start = new Date();
    let end = new Date();
    end.setHours(23, 59, 59, 999);

    if (startDate || endDate) {
      const parsed = parseDateRange(startDate, endDate);
      if (parsed.error) {
        return res.status(400).json({ success: false, message: parsed.error });
      }
      start = parsed.start;
      end = parsed.end;
    } else if (period === 'weekly') {
      start.setDate(start.getDate() - 7);
      start.setHours(0, 0, 0, 0);
    } else if (period === 'monthly') {
      start.setDate(start.getDate() - 30);
      start.setHours(0, 0, 0, 0);
    } else {
      start.setHours(0, 0, 0, 0);
    }

    filter.createdAt = { $gte: start, $lte: end };

    const payments = await Payment.find(filter).sort({ createdAt: 1 });

    const totalGrossSales = payments.reduce((acc, p) => acc + finiteNumber(p.subtotal), 0);
    const totalDiscounts = payments.reduce((acc, p) => acc + finiteNumber(p.discountAmount), 0);
    const totalTaxCollected = payments.reduce((acc, p) => acc + finiteNumber(p.taxAmount), 0);
    const totalNetSales = payments.reduce((acc, p) => acc + finiteNumber(p.grandTotal), 0);

    res.status(200).json({
      success: true,
      data: {
        totalOrdersPaid: payments.length,
        totalGrossSales: Math.round(totalGrossSales * 100) / 100,
        totalDiscounts: Math.round(totalDiscounts * 100) / 100,
        totalTaxCollected: Math.round(totalTaxCollected * 100) / 100,
        totalNetSales: Math.round(totalNetSales * 100) / 100,
        payments
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reports/products
exports.getProductReport = async (req, res, next) => {
  try {
    const orders = await Order.find({ orderStatus: 'Completed' });
    const productMap = {};

    orders.forEach(order => {
      (order.items || []).forEach(item => {
        const qty = finiteNumber(item.quantity);
        const unitPrice = finiteNumber(item.price);
        if (!productMap[item.name]) {
          productMap[item.name] = {
            name: item.name,
            totalQuantity: 0,
            unitPrice,
            totalRevenue: 0
          };
        }
        productMap[item.name].totalQuantity += qty;
        productMap[item.name].totalRevenue += (unitPrice * qty);
      });
    });

    const products = Object.values(productMap)
      .map(p => ({ ...p, totalRevenue: Math.round(p.totalRevenue * 100) / 100 }))
      .sort((a, b) => b.totalQuantity - a.totalQuantity);

    res.status(200).json({ success: true, count: products.length, data: products });
  } catch (error) {
    next(error);
  }
};

// GET /api/reports/inventory
exports.getInventoryReport = async (req, res, next) => {
  try {
    const ingredients = await Ingredient.find().populate('supplierId', 'name');

    let totalValuation = 0;
    const lowStockList = [];
    const thirtyDays = new Date();
    thirtyDays.setDate(thirtyDays.getDate() + 30);
    const expiringList = [];

    ingredients.forEach(i => {
      const stock = finiteNumber(i.currentStock);
      const cost = finiteNumber(i.unitCost);
      const minLevel = finiteNumber(i.minStockLevel);
      totalValuation += (stock * cost);
      if (stock <= minLevel) {
        lowStockList.push(i);
      }
      if (i.expiryDate && !Number.isNaN(new Date(i.expiryDate).getTime()) && new Date(i.expiryDate) <= thirtyDays) {
        expiringList.push(i);
      }
    });

    res.status(200).json({
      success: true,
      data: {
        totalItemsCount: ingredients.length,
        totalValuation: Math.round(totalValuation * 100) / 100,
        lowStockCount: lowStockList.length,
        expiringSoonCount: expiringList.length,
        lowStockList,
        expiringList,
        ingredients
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reports/profit-loss (Crucial Financial Calculation)
exports.getProfitLossReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = {};
    const expenseDateFilter = {};

    if (startDate || endDate) {
      const parsed = parseDateRange(startDate, endDate);
      if (parsed.error) {
        return res.status(400).json({ success: false, message: parsed.error });
      }
      dateFilter.createdAt = { $gte: parsed.start, $lte: parsed.end };
      expenseDateFilter.date = { $gte: parsed.start, $lte: parsed.end };
    }

    // 1. Revenue
    const payments = await Payment.find({ ...dateFilter, paymentStatus: 'Paid' });
    const grossRevenue = payments.reduce((acc, p) => acc + finiteNumber(p.grandTotal), 0);

    // 2. Expenses
    const expenses = await Expense.find(expenseDateFilter);
    const totalOperatingExpenses = expenses.reduce((acc, e) => acc + finiteNumber(e.amount), 0);

    // Categorized expenses
    const expenseCategoryMap = {};
    expenses.forEach(e => {
      const cat = e.category || 'Uncategorized';
      expenseCategoryMap[cat] = Math.round(((expenseCategoryMap[cat] || 0) + finiteNumber(e.amount)) * 100) / 100;
    });

    // 3. Estimated Raw Material Cost (COGS) ~ 28% of food sales or calculated
    const estimatedCOGS = Math.round((grossRevenue * 0.28) * 100) / 100;

    // 4. Net Operating Profit
    const netProfit = Math.round((grossRevenue - estimatedCOGS - totalOperatingExpenses) * 100) / 100;
    const profitMargin = grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 1000) / 10 : 0;

    res.status(200).json({
      success: true,
      data: {
        grossRevenue: Math.round(grossRevenue * 100) / 100,
        estimatedCOGS,
        totalOperatingExpenses: Math.round(totalOperatingExpenses * 100) / 100,
        netProfit,
        profitMargin,
        expenseCategoryBreakdown: expenseCategoryMap
      }
    });
  } catch (error) {
    next(error);
  }
};

exports._helpers = { parseDateRange, finiteNumber };