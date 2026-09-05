const MenuCategory = require('../models/MenuCategory');
const MenuItem = require('../models/MenuItem');
const Recipe = require('../models/Recipe');
const { logAudit } = require('../utils/auditLogger');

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
    const category = await MenuCategory.create(req.body);
    await logAudit({ req, action: 'CATEGORY_CREATE', entity: 'MenuCategory', entityId: category._id, details: { name: category.name } });
    res.status(201).json({ success: true, message: 'Category created successfully.', data: category });
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const category = await MenuCategory.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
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
    await MenuCategory.findByIdAndDelete(req.params.id);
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
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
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
    const item = await MenuItem.create(req.body);
    await logAudit({ req, action: 'MENU_ITEM_CREATE', entity: 'MenuItem', entityId: item._id, details: { name: item.name, price: item.price } });
    res.status(201).json({ success: true, message: 'Menu item created successfully.', data: item });
  } catch (error) {
    next(error);
  }
};

exports.updateMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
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
    await MenuItem.findByIdAndDelete(req.params.id);
    await Recipe.findOneAndDelete({ menuItemId: req.params.id });
    res.status(200).json({ success: true, message: 'Menu item and its recipe deleted successfully.' });
  } catch (error) {
    next(error);
  }
};