const MenuCategory = require('../models/MenuCategory');
const MenuItem = require('../models/MenuItem');
const Recipe = require('../models/Recipe');
const { logAudit } = require('../utils/auditLogger');

const CATEGORY_FIELDS = ['name', 'description', 'icon', 'displayOrder', 'isActive'];
const MENU_ITEM_FIELDS = [
  'name',
  'description',
  'categoryId',
  'price',
  'costPrice',
  'isAvailable',
  'isVegetarian',
  'isVegan',
  'isGlutenFree',
  'spiceLevel',
  'prepTimeMinutes',
  'image',
  'tags'
];

function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pickFields(source, allowedFields) {
  const payload = {};
  if (!source || typeof source !== 'object') return payload;
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
      payload[field] = source[field];
    }
  }
  return payload;
}

function validateMenuItemPayload(payload, { requireCoreFields = false } = {}) {
  if (requireCoreFields && (typeof payload.name !== 'string' || !payload.name.trim())) {
    return 'Menu item name is required.';
  }
  if (payload.name !== undefined) {
    if (typeof payload.name !== 'string' || !payload.name.trim()) {
      return 'Menu item name must be a non-empty string.';
    }
    payload.name = payload.name.trim();
  }
  if (requireCoreFields && payload.price === undefined) {
    return 'Menu item price is required.';
  }
  if (payload.price !== undefined) {
    const price = Number(payload.price);
    if (!Number.isFinite(price) || price < 0) {
      return 'Menu item price must be a non-negative finite number.';
    }
    payload.price = Math.round(price * 100) / 100;
  }
  if (payload.costPrice !== undefined) {
    const cost = Number(payload.costPrice);
    if (!Number.isFinite(cost) || cost < 0) {
      return 'Cost price must be a non-negative finite number.';
    }
    payload.costPrice = Math.round(cost * 100) / 100;
  }
  if (payload.prepTimeMinutes !== undefined) {
    const prep = Number(payload.prepTimeMinutes);
    if (!Number.isFinite(prep) || prep < 0 || prep > 1440) {
      return 'Preparation time must be between 0 and 1440 minutes.';
    }
    payload.prepTimeMinutes = Math.round(prep);
  }
  return null;
}

// Categories
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await MenuCategory.find().sort({ displayOrder: 1, name: 1 });
    res.status(200).json({ success: true, count: categories.length, data: categories });
  } catch (error) {
    next(error);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, CATEGORY_FIELDS);
    if (typeof payload.name !== 'string' || !payload.name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required.' });
    }
    payload.name = payload.name.trim();
    if (payload.displayOrder !== undefined && (!Number.isFinite(Number(payload.displayOrder)) || Number(payload.displayOrder) < 0)) {
      return res.status(400).json({ success: false, message: 'Display order must be a non-negative number.' });
    }

    const category = await MenuCategory.create(payload);
    await logAudit({ req, action: 'CATEGORY_CREATE', entity: 'MenuCategory', entityId: category._id, details: { name: category.name } });
    res.status(201).json({ success: true, message: 'Category created successfully.', data: category });
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, CATEGORY_FIELDS);
    if (payload.name !== undefined) {
      if (typeof payload.name !== 'string' || !payload.name.trim()) {
        return res.status(400).json({ success: false, message: 'Category name must be a non-empty string.' });
      }
      payload.name = payload.name.trim();
    }
    const category = await MenuCategory.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
    res.status(200).json({ success: true, message: 'Category updated.', data: category });
  } catch (error) {
    next(error);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const itemsCount = await MenuItem.countDocuments({ categoryId: req.params.id });
    if (itemsCount > 0) {
      return res.status(400).json({ success: false, message: `Cannot delete category. It contains ${itemsCount} menu items.` });
    }
    const deleted = await MenuCategory.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    res.status(200).json({ success: true, message: 'Category deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// Menu Items
exports.getMenuItems = async (req, res, next) => {
  try {
    const { categoryId, isAvailable, isVegetarian, search } = req.query;
    const filter = {};
    if (categoryId) filter.categoryId = categoryId;
    if (isAvailable !== undefined) filter.isAvailable = isAvailable === 'true';
    if (isVegetarian !== undefined) filter.isVegetarian = isVegetarian === 'true';
    if (typeof search === 'string' && search.trim()) {
      const safeSearch = escapeRegex(search.trim().slice(0, 100));
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const items = await MenuItem.find(filter)
      .populate('categoryId', 'name icon')
      .sort({ name: 1 });

    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    next(error);
  }
};

exports.createMenuItem = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, MENU_ITEM_FIELDS);
    const validationError = validateMenuItemPayload(payload, { requireCoreFields: true });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const item = await MenuItem.create(payload);
    await logAudit({ req, action: 'MENU_ITEM_CREATE', entity: 'MenuItem', entityId: item._id, details: { name: item.name, price: item.price } });
    res.status(201).json({ success: true, message: 'Menu item created successfully.', data: item });
  } catch (error) {
    next(error);
  }
};

exports.updateMenuItem = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, MENU_ITEM_FIELDS);
    const validationError = validateMenuItemPayload(payload);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const item = await MenuItem.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: 'Menu item not found.' });
    await logAudit({ req, action: 'MENU_ITEM_UPDATE', entity: 'MenuItem', entityId: item._id, details: { name: item.name, price: item.price } });
    res.status(200).json({ success: true, message: 'Menu item updated.', data: item });
  } catch (error) {
    next(error);
  }
};

exports.toggleAvailability = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Menu item not found.' });

    item.isAvailable = !item.isAvailable;
    await item.save();

    res.status(200).json({
      success: true,
      message: `${item.name} is now ${item.isAvailable ? 'Available' : 'Unavailable'}.`,
      data: item
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteMenuItem = async (req, res, next) => {
  try {
    const deleted = await MenuItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Menu item not found.' });
    }
    await Recipe.findOneAndDelete({ menuItemId: req.params.id });
    res.status(200).json({ success: true, message: 'Menu item and its recipe deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

exports._helpers = { escapeRegex, pickFields, validateMenuItemPayload };