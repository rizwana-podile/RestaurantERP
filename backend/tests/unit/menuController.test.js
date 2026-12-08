const test = require('node:test');
const assert = require('node:assert/strict');
const menuController = require('../../controllers/menuController');
const MenuCategory = require('../../models/MenuCategory');
const MenuItem = require('../../models/MenuItem');

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
}

test('escapeRegex escapes special regex metacharacters', () => {
  const escaped = menuController._helpers.escapeRegex('pizza (large) + $10 [special].*');
  assert.equal(escaped, 'pizza \\(large\\) \\+ \\$10 \\[special\\]\\.\\*');
  assert.doesNotThrow(() => new RegExp(escaped, 'i'));
});

test('validateMenuItemPayload rejects negative prices and blank names', () => {
  assert.match(
    menuController._helpers.validateMenuItemPayload({ name: '   ', price: 12 }, { requireCoreFields: true }),
    /name/i
  );
  assert.match(
    menuController._helpers.validateMenuItemPayload({ name: 'Burger', price: -5 }, { requireCoreFields: true }),
    /price/i
  );
  const valid = { name: '  Margherita Pizza  ', price: '12.345' };
  assert.equal(menuController._helpers.validateMenuItemPayload(valid, { requireCoreFields: true }), null);
  assert.equal(valid.name, 'Margherita Pizza');
  assert.equal(valid.price, 12.35);
});

test('createCategory rejects missing name and strips unexpected fields', async () => {
  const resBad = createRes();
  await menuController.createCategory({ body: { name: '  ' } }, resBad, (err) => { throw err; });
  assert.equal(resBad.statusCode, 400);

  let captured = null;
  const origCreate = MenuCategory.create;
  MenuCategory.create = async (payload) => {
    captured = payload;
    return { _id: 'cat1', ...payload };
  };
  try {
    const resOk = createRes();
    await menuController.createCategory(
      { body: { name: 'Desserts', displayOrder: 2, __protoPollute: true, adminFlag: true }, user: null },
      resOk,
      (err) => { throw err; }
    );
    assert.equal(resOk.statusCode, 201);
    assert.deepEqual(captured, { name: 'Desserts', displayOrder: 2 });
  } finally {
    MenuCategory.create = origCreate;
  }
});

test('deleteMenuItem returns 404 when menu item does not exist', async () => {
  const origDelete = MenuItem.findByIdAndDelete;
  MenuItem.findByIdAndDelete = async () => null;
  try {
    const res = createRes();
    await menuController.deleteMenuItem({ params: { id: 'missing-id' } }, res, (err) => { throw err; });
    assert.equal(res.statusCode, 404);
    assert.equal(res.body.success, false);
  } finally {
    MenuItem.findByIdAndDelete = origDelete;
  }
});
