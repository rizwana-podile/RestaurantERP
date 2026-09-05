const Ingredient = require('../models/Ingredient');
const InventoryTransaction = require('../models/InventoryTransaction');
const Notification = require('../models/Notification');
const { logAudit } = require('../utils/auditLogger');

// GET /api/inventory
exports.getInventory = async (req, res, next) => {
  try {
    const { category, lowStock, expiringSoon, search } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } }
      ];
    }

    let ingredients = await Ingredient.find(filter)
      .populate('supplierId', 'name contactPerson phone')
      .sort({ name: 1 });

    if (lowStock === 'true') {
      ingredients = ingredients.filter(i => i.currentStock <= i.minStockLevel);
    }

    if (expiringSoon === 'true') {
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      ingredients = ingredients.filter(i => i.expiryDate && new Date(i.expiryDate) <= thirtyDaysFromNow);
    }

    res.status(200).json({ success: true, count: ingredients.length, data: ingredients });
  } catch (error) {
    next(error);
  }
};

// POST /api/inventory
exports.createIngredient = async (req, res, next) => {
  try {
    const existing = await Ingredient.findOne({ sku: req.body.sku.toUpperCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Ingredient with this SKU already exists.' });
    }

    const ingredient = await Ingredient.create({
      ...req.body,
      sku: req.body.sku.toUpperCase()
    });

    if (ingredient.currentStock > 0) {
      await InventoryTransaction.create({
        ingredientId: ingredient._id,
        transactionType: 'STOCK_IN',
        quantity: ingredient.currentStock,
        unit: ingredient.unit,
        previousStock: 0,
        newStock: ingredient.currentStock,
        performedBy: req.user ? req.user._id : null,
        notes: 'Initial stock entry'
      });
    }

    await logAudit({
      req,
      action: 'INGREDIENT_CREATE',
      entity: 'Ingredient',
      entityId: ingredient._id,
      details: { name: ingredient.name, sku: ingredient.sku, currentStock: ingredient.currentStock }
    });

    res.status(201).json({ success: true, message: 'Ingredient created successfully.', data: ingredient });
  } catch (error) {
    next(error);
  }
};

// PUT /api/inventory/:id
exports.updateIngredient = async (req, res, next) => {
  try {
    const ingredient = await Ingredient.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!ingredient) return res.status(404).json({ success: false, message: 'Ingredient not found.' });

    res.status(200).json({ success: true, message: 'Ingredient updated.', data: ingredient });
  } catch (error) {
    next(error);
  }
};

// POST /api/inventory/:id/adjust
exports.adjustStock = async (req, res, next) => {
  try {
    const { adjustmentType, quantity, notes = '' } = req.body; // adjustmentType: 'STOCK_IN', 'STOCK_OUT', 'WASTAGE_SPOILAGE', 'ADJUSTMENT'
    const adjQty = Number(quantity);
    if (!adjQty || adjQty === 0) {
      return res.status(400).json({ success: false, message: 'Please provide a non-zero adjustment quantity.' });
    }

    const ingredient = await Ingredient.findById(req.params.id);
    if (!ingredient) return res.status(404).json({ success: false, message: 'Ingredient not found.' });

    const prevStock = ingredient.currentStock;
    let newStock = prevStock;

    if (adjustmentType === 'STOCK_IN') {
      newStock = prevStock + Math.abs(adjQty);
    } else {
      newStock = Math.max(0, prevStock - Math.abs(adjQty));
    }

    ingredient.currentStock = Math.round(newStock * 1000) / 1000;
    await ingredient.save();

    const transaction = await InventoryTransaction.create({
      ingredientId: ingredient._id,
      transactionType: adjustmentType,
      quantity: adjustmentType === 'STOCK_IN' ? Math.abs(adjQty) : -Math.abs(adjQty),
      unit: ingredient.unit,
      previousStock: prevStock,
      newStock: ingredient.currentStock,
      referenceType: 'ManualAdjustment',
      performedBy: req.user ? req.user._id : null,
      notes
    });

    // Check low stock
    if (ingredient.currentStock <= ingredient.minStockLevel) {
      await Notification.create({
        title: 'Low Stock Alert',
        message: `${ingredient.name} has fallen to ${ingredient.currentStock} ${ingredient.unit}.`,
        type: 'LOW_STOCK',
        link: '/inventory'
      });
    }

    await logAudit({
      req,
      action: 'STOCK_ADJUSTMENT',
      entity: 'Ingredient',
      entityId: ingredient._id,
      details: { name: ingredient.name, adjustmentType, quantity: adjQty, prevStock, newStock: ingredient.currentStock }
    });

    res.status(200).json({
      success: true,
      message: 'Stock adjusted successfully.',
      data: { ingredient, transaction }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/inventory/:id/transactions
exports.getIngredientTransactions = async (req, res, next) => {
  try {
    const transactions = await InventoryTransaction.find({ ingredientId: req.params.id })
      .populate('performedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({ success: true, count: transactions.length, data: transactions });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/inventory/:id
exports.deleteIngredient = async (req, res, next) => {
  try {
    await Ingredient.findByIdAndDelete(req.params.id);
    await InventoryTransaction.deleteMany({ ingredientId: req.params.id });
    res.status(200).json({ success: true, message: 'Ingredient and transaction history deleted.' });
  } catch (error) {
    next(error);
  }
};