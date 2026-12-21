const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Recipe = require('../../models/Recipe');
const auditLogger = require('../../utils/auditLogger');
const controller = require('../../controllers/recipeController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('recipeController validation and guards', () => {
  beforeEach(() => {
    auditLogger.logAudit = async () => {};
  });

  it('rejects non-array ingredients without throwing TypeError', async () => {
    const res = makeRes();
    await controller.createOrUpdateRecipe({ body: { menuItemId: new mongoose.Types.ObjectId().toString(), ingredients: null } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
  });

  it('rejects zero/negative ingredient quantities', async () => {
    const res = makeRes();
    await controller.createOrUpdateRecipe({
      body: {
        menuItemId: new mongoose.Types.ObjectId().toString(),
        ingredients: [{ ingredientId: new mongoose.Types.ObjectId().toString(), quantity: 0, unit: 'kg' }]
      }
    }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
  });

  it('returns 404 when recipe is missing on getRecipeByMenuItem and deleteRecipe', async () => {
    Recipe.findOne = () => ({ populate: () => ({ populate: async () => null }) });
    const res1 = makeRes();
    await controller.getRecipeByMenuItem({ params: { menuItemId: new mongoose.Types.ObjectId().toString() } }, res1, (e) => { throw e; });
    assert.equal(res1.statusCode, 404);

    Recipe.findByIdAndDelete = async () => null;
    const res2 = makeRes();
    await controller.deleteRecipe({ params: { id: new mongoose.Types.ObjectId().toString() } }, res2, (e) => { throw e; });
    assert.equal(res2.statusCode, 404);
  });
});
