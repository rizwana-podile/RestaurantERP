const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Table = require('../models/Table');
const Ingredient = require('../models/Ingredient');
const Expense = require('../models/Expense');
const Customer = require('../models/Customer');

// GET /api/dashboard
exports.getDashboardData = async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    // 1. Sales metrics from Payments
    const todayPayments = await Payment.find({
      createdAt: { $gte: startOfToday, $lte: endOfToday },
      paymentStatus: 'Paid'
    });
    const todaySales = todayPayments.reduce((acc, p) => acc + (p.grandTotal || 0), 0);

    // 2. Orders metrics
    const todayOrders = await Order.find({
      createdAt: { $gte: startOfToday, $lte: endOfToday }
    });
    const pendingOrdersCount = todayOrders.filter(o => ['Pending', 'Confirmed', 'Preparing', 'Ready'].includes(o.orderStatus)).length;
    const completedOrdersCount = todayOrders.filter(o => o.orderStatus === 'Completed').length;
    const cancelledOrdersCount = todayOrders.filter(o => o.orderStatus === 'Cancelled').length;

    // 3. Customers count
    const totalCustomers = await Customer.countDocuments();

    // 4. Tables overview
    const allTables = await Table.find();
    const availableTables = allTables.filter(t => t.status === 'Available').length;
    const occupiedTables = allTables.filter(t => t.status === 'Occupied').length;
    const reservedTables = allTables.filter(t => t.status === 'Reserved').length;

    // 5. Low-stock ingredients
    const allIngredients = await Ingredient.find();
    const lowStockIngredients = allIngredients.filter(i => i.currentStock <= i.minStockLevel);

    // 6. Today's Expenses
    const todayExpensesList = await Expense.find({
      date: { $gte: startOfToday, $lte: endOfToday }
    });
    const todayExpenses = todayExpensesList.reduce((acc, e) => acc + (e.amount || 0), 0);

    // 7. Net Sales Today
    const netSales = todaySales - todayExpenses;

    // 8. Revenue & Orders Trend (Last 7 Days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const weeklyPayments = await Payment.find({
      createdAt: { $gte: sevenDaysAgo },
      paymentStatus: 'Paid'
    });

    const weeklyOrders = await Order.find({
      createdAt: { $gte: sevenDaysAgo }
    });

    const dayMap = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      dayMap[dateStr] = { date: dateStr, day: dayName, revenue: 0, orders: 0 };
    }

    weeklyPayments.forEach(p => {
      const pDate = p.createdAt.toISOString().split('T')[0];
      if (dayMap[pDate]) {
        dayMap[pDate].revenue += (p.grandTotal || 0);
      }
    });

    weeklyOrders.forEach(o => {
      const oDate = o.createdAt.toISOString().split('T')[0];
      if (dayMap[oDate]) {
        dayMap[oDate].orders += 1;
      }
    });

    const revenueChart = Object.values(dayMap).map(item => ({
      ...item,
      revenue: Math.round(item.revenue * 100) / 100
    }));

    // 9. Popular Menu Items
    const completedOrders = await Order.find({ orderStatus: 'Completed' });
    const itemSalesMap = {};
    completedOrders.forEach(order => {
      order.items.forEach(item => {
        if (!itemSalesMap[item.name]) {
          itemSalesMap[item.name] = { name: item.name, count: 0, revenue: 0 };
        }
        itemSalesMap[item.name].count += item.quantity;
        itemSalesMap[item.name].revenue += (item.price * item.quantity);
      });
    });
    const popularItems = Object.values(itemSalesMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 10. Recent Orders (last 5)
    const recentOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('tableId', 'tableNumber');

    // 11. Recent Payments (last 5)
    const recentPayments = await Payment.find()
      .sort({ createdAt: -1 })
      .limit(5);

    // 12. Inventory Alerts
    const inventoryAlerts = lowStockIngredients.slice(0, 6).map(ing => ({
      id: ing._id,
      name: ing.name,
      sku: ing.sku,
      currentStock: ing.currentStock,
      minStockLevel: ing.minStockLevel,
      unit: ing.unit
    }));

    res.status(200).json({
      success: true,
      data: {
        summary: {
          todaySales: Math.round(todaySales * 100) / 100,
          todayOrders: todayOrders.length,
          pendingOrdersCount,
          completedOrdersCount,
          cancelledOrdersCount,
          totalCustomers,
          availableTables,
          occupiedTables,
          reservedTables,
          totalTables: allTables.length,
          lowStockCount: lowStockIngredients.length,
          todayExpenses: Math.round(todayExpenses * 100) / 100,
          netSales: Math.round(netSales * 100) / 100
        },
        revenueChart,
        popularItems,
        recentOrders,
        recentPayments,
        inventoryAlerts
      }
    });
  } catch (error) {
    next(error);
  }
};