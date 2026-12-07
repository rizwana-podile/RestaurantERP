const Order = require('../models/Order');
const Table = require('../models/Table');
const Customer = require('../models/Customer');
const Recipe = require('../models/Recipe');
const Ingredient = require('../models/Ingredient');
const InventoryTransaction = require('../models/InventoryTransaction');
const Notification = require('../models/Notification');
const { calcOrderTotal } = require('../utils/calcOrderTotal');
const { logAudit } = require('../utils/auditLogger');

// Deduct inventory ingredients according to recipes
const deductStockForOrder = async (order, userId) => {
  if (order.stockDeducted) return;

  for (const item of order.items) {
    const recipe = await Recipe.findOne({ menuItemId: item.menuItemId });
    if (!recipe) continue;

    for (const ingReq of recipe.ingredients) {
      const ingredient = await Ingredient.findById(ingReq.ingredientId);
      if (!ingredient) continue;

      const totalQuantityToDeduct = ingReq.quantity * item.quantity;
      const prevStock = ingredient.currentStock;
      const newStock = Math.max(0, prevStock - totalQuantityToDeduct);

      ingredient.currentStock = Math.round(newStock * 1000) / 1000;
      await ingredient.save();

      await InventoryTransaction.create({
        ingredientId: ingredient._id,
        transactionType: 'ORDER_RECIPE_CONSUMPTION',
        quantity: -totalQuantityToDeduct,
        unit: ingReq.unit,
        previousStock: prevStock,
        newStock: ingredient.currentStock,
        referenceId: order.orderNumber,
        referenceType: 'Order',
        performedBy: userId || null,
        notes: `Recipe consumption for ${item.quantity}x ${item.name}`
      });

      // Low stock notification check
      if (ingredient.currentStock <= ingredient.minStockLevel) {
        await Notification.create({
          title: 'Low Stock Alert',
          message: `${ingredient.name} (${ingredient.sku}) has reached ${ingredient.currentStock} ${ingredient.unit} (Min: ${ingredient.minStockLevel} ${ingredient.unit}).`,
          type: 'LOW_STOCK',
          link: '/inventory'
        });
      }
    }
  }

  order.stockDeducted = true;
  await order.save();
};

// GET /api/orders
exports.getOrders = async (req, res, next) => {
  try {
    const { orderStatus, paymentStatus, orderType, search, tableId, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (orderStatus) filter.orderStatus = orderStatus;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (orderType) filter.orderType = orderType;
    if (tableId) filter.tableId = tableId;
    if (search) {
      filter.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerPhone: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;
    const total = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .populate('tableId', 'tableNumber section')
      .populate('waiterId', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      count: orders.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      data: orders
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/orders/:id
exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('tableId', 'tableNumber section capacity')
      .populate('waiterId', 'name')
      .populate('customerId');

    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

const ALLOWED_ORDER_TYPES = ['Dine-in', 'Takeaway', 'Delivery'];
const ALLOWED_ORDER_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Served', 'Completed', 'Cancelled'];

// POST /api/orders
exports.createOrder = async (req, res, next) => {
  try {
    const {
      orderType = 'Dine-in',
      tableId,
      customerId,
      customerName = 'Walk-in Guest',
      customerPhone = '',
      items,
      discountType = 'Percentage',
      discountValue = 0,
      taxPercentage = 5,
      kitchenNotes = ''
    } = req.body;

    if (!ALLOWED_ORDER_TYPES.includes(orderType)) {
      return res.status(400).json({ success: false, message: 'Invalid order type.' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Order must contain at least one item.' });
    }

    for (const item of items) {
      const price = Number(item?.price);
      const qty = Number(item?.quantity);
      if (!item || !item.menuItemId || !item.name || !Number.isFinite(price) || price < 0 || !Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({
          success: false,
          message: 'Each order item must have a menuItemId, name, non-negative price, and positive integer quantity.'
        });
      }
    }

    // Backend financial recalculation
    const totals = calcOrderTotal({ items, discountType, discountValue, taxPercentage });

    const orderCount = await Order.countDocuments();
    const orderNumber = `ORD-${new Date().getFullYear()}-${String(orderCount + 1).padStart(5, '0')}`;

    const order = await Order.create({
      orderNumber,
      orderType,
      tableId: tableId || null,
      customerId: customerId || null,
      customerName,
      customerPhone,
      waiterId: req.user ? req.user._id : null,
      items: items.map(i => ({
        menuItemId: i.menuItemId,
        name: i.name,
        price: Number(i.price),
        quantity: Number(i.quantity) || 1,
        notes: i.notes || '',
        customizations: i.customizations || [],
        status: 'Pending'
      })),
      subtotal: totals.subtotal,
      discountType,
      discountValue: Number(discountValue) || 0,
      discountAmount: totals.discountAmount,
      taxPercentage: Number(taxPercentage) || 5,
      taxAmount: totals.taxAmount,
      grandTotal: totals.grandTotal,
      orderStatus: 'Pending',
      paymentStatus: 'Pending',
      kitchenNotes
    });

    // If Dine-in with table, mark Table Occupied
    if (orderType === 'Dine-in' && tableId) {
      await Table.findByIdAndUpdate(tableId, {
        status: 'Occupied',
        currentOrderId: order._id
      });
    }

    // Send Notification
    await Notification.create({
      title: 'New Order Received',
      message: `Order ${orderNumber} (${orderType}) created for ${customerName}. Total: $${totals.grandTotal}`,
      type: 'NEW_ORDER',
      link: '/orders'
    });

    await logAudit({
      req,
      action: 'ORDER_CREATE',
      entity: 'Order',
      entityId: order._id,
      details: { orderNumber, orderType, grandTotal: totals.grandTotal, tableId }
    });

    res.status(201).json({ success: true, message: 'Order created successfully.', data: order });
  } catch (error) {
    next(error);
  }
};

// PUT /api/orders/:id/status
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid order status.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    if (['Completed', 'Cancelled'].includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status of an order that is already ${order.orderStatus.toLowerCase()}.`
      });
    }

    const prevStatus = order.orderStatus;
    order.orderStatus = status;

    // Item statuses sync
    if (['Preparing', 'Ready', 'Served'].includes(status)) {
      order.items.forEach(item => {
        item.status = status;
      });
    }

    // Workflow completion
    if (status === 'Completed') {
      // Stock deduction
      await deductStockForOrder(order, req.user ? req.user._id : null);

      // Free table
      if (order.tableId) {
        await Table.findByIdAndUpdate(order.tableId, {
          status: 'Available',
          currentOrderId: null
        });
      }
    }

    // Workflow cancellation
    if (status === 'Cancelled') {
      if (order.tableId) {
        await Table.findByIdAndUpdate(order.tableId, {
          status: 'Available',
          currentOrderId: null
        });
      }
    }

    await order.save();

    await logAudit({
      req,
      action: 'ORDER_STATUS_UPDATE',
      entity: 'Order',
      entityId: order._id,
      details: { orderNumber: order.orderNumber, from: prevStatus, to: status }
    });

    res.status(200).json({ success: true, message: `Order status changed to ${status}.`, data: order });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/orders/:id
exports.deleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    if (order.tableId) {
      await Table.findByIdAndUpdate(order.tableId, { status: 'Available', currentOrderId: null });
    }

    await Order.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Order deleted successfully.' });
  } catch (error) {
    next(error);
  }
};