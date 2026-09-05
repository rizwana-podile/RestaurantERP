const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Ingredient = require('../models/Ingredient');
const Customer = require('../models/Customer');

// GET /api/reports/sales
exports.getSalesReport = async (req, res, next) => {
  try {
    const { period = 'daily', startDate, endDate } = req.query;
    const filter = { paymentStatus: 'Paid' };

    let start = new Date();
    let end = new Date();
    end.setHours(23, 59, 59, 999);

    if (startDate && endDate) {
      start = new Date(startDate);
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    } else if (period === 'daily') {
      start.setHours(0, 0, 0, 0);
    } else if (period === 'weekly') {
      start.setDate(start.getDate() - 7);
      start.setHours(0, 0, 0, 0);
    } else if (period === 'monthly') {
      start.setDate(start.getDate() - 30);
      start.setHours(0, 0, 0, 0);
    }

    filter.createdAt = { $gte: start, $lte: end };

    const payments = await Payment.find(filter).sort({ createdAt: 1 });

    const totalGrossSales = payments.reduce((acc, p) => acc + (p.subtotal || 0), 0);
    const totalDiscounts = payments.reduce((acc, p) => acc + (p.discountAmount || 0), 0);
    const totalTaxCollected = payments.reduce((acc, p) => acc + (p.taxAmount || 0), 0);
    const totalNetSales = payments.reduce((acc, p) => acc + (p.grandTotal || 0), 0);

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
      order.items.forEach(item => {
        if (!productMap[item.name]) {
          productMap[item.name] = {
            name: item.name,
            totalQuantity: 0,
            unitPrice: item.price,
            totalRevenue: 0
          };
        }
        productMap[item.name].totalQuantity += item.quantity;
        productMap[item.name].totalRevenue += (item.price * item.quantity);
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
      totalValuation += (i.currentStock * i.unitCost);
      if (i.currentStock <= i.minStockLevel) {
        lowStockList.push(i);
      }
      if (i.expiryDate && new Date(i.expiryDate) <= thirtyDays) {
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
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const e = new Date(endDate);
        e.setHours(23, 59, 59, 999);
        dateFilter.createdAt.$lte = e;
      }
    }

    // 1. Revenue
    const payments = await Payment.find({ ...dateFilter, paymentStatus: 'Paid' });
    const grossRevenue = payments.reduce((acc, p) => acc + (p.grandTotal || 0), 0);

    // 2. Expenses
    const expenseDateFilter = {};
    if (startDate || endDate) {
      expenseDateFilter.date = {};
      if (startDate) expenseDateFilter.date.$gte = new Date(startDate);
      if (endDate) {
        const e = new Date(endDate);
        e.setHours(23, 59, 59, 999);
        expenseDateFilter.date.$lte = e;
      }
    }
    const expenses = await Expense.find(expenseDateFilter);
    const totalOperatingExpenses = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);

    // Categorized expenses
    const expenseCategoryMap = {};
    expenses.forEach(e => {
      expenseCategoryMap[e.category] = (expenseCategoryMap[e.category] || 0) + e.amount;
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