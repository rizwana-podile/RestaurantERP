import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useNotifications } from '../context/NotificationContext';
import { Modal, EmptyState } from '../components/common/CommonComponents';
import { Scroll, Plus, Trash2, Edit2, CheckCircle } from 'lucide-react';

export const RecipesPage = () => {
  const [recipes, setRecipes] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Recipe Form
  const [selectedMenuItemId, setSelectedMenuItemId] = useState('');
  const [recipeIngredients, setRecipeIngredients] = useState([]);
  const [instructions, setInstructions] = useState('');

  const { showToast } = useNotifications();

  const fetchRecipes = async () => {
    try {
      setLoading(true);
      const [recRes, itemRes, ingRes] = await Promise.all([
        api.get('/recipes'),
        api.get('/menu/items'),
        api.get('/inventory')
      ]);
      if (recRes.data.success) setRecipes(recRes.data.data);
      if (itemRes.data.success) setMenuItems(itemRes.data.data);
      if (ingRes.data.success) setIngredients(ingRes.data.data);
    } catch (err) {
      showToast('Failed to load recipes and ingredients', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecipes();
  }, []);

  const handleOpenBuilder = (existing = null) => {
    if (existing) {
      setSelectedMenuItemId(existing.menuItemId?._id || existing.menuItemId);
      setRecipeIngredients(
        existing.ingredients.map((i) => ({
          ingredientId: i.ingredientId?._id || i.ingredientId,
          quantity: i.quantity,
          unit: i.unit
        }))
      );
      setInstructions(existing.preparationInstructions || '');
    } else {
      setSelectedMenuItemId(menuItems[0]?._id || '');
      setRecipeIngredients([]);
      setInstructions('');
    }
    setIsModalOpen(true);
  };

  const handleAddIngredientRow = () => {
    if (ingredients.length === 0) return;
    setRecipeIngredients((prev) => [
      ...prev,
      {
        ingredientId: ingredients[0]._id,
        quantity: 0.1,
        unit: ingredients[0].unit
      }
    ]);
  };

  const handleRemoveIngredientRow = (idx) => {
    setRecipeIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateRow = (idx, field, value) => {
    setRecipeIngredients((prev) => {
      const updated = [...prev];
      updated[idx][field] = value;
      if (field === 'ingredientId') {
        const found = ingredients.find((ing) => ing._id === value);
        if (found) updated[idx].unit = found.unit;
      }
      return updated;
    });
  };

  const handleSaveRecipe = async (e) => {
    e.preventDefault();
    if (recipeIngredients.length === 0) {
      showToast('Please specify at least one raw ingredient for this recipe.', 'warning');
      return;
    }
    try {
      const res = await api.post('/recipes', {
        menuItemId: selectedMenuItemId,
        ingredients: recipeIngredients,
        preparationInstructions: instructions
      });
      if (res.data.success) {
        showToast('Recipe configured successfully!', 'success');
        setIsModalOpen(false);
        fetchRecipes();
      }
    } catch (err) {
      showToast('Failed to save recipe', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <Scroll className="w-5 h-5 text-amber-500" />
            <span>Recipe & Ingredient Consumption</span>
          </h1>
          <p className="text-xs text-slate-500">
            Link dishes to raw inventory ingredients. Order completion automatically deducts stock!
          </p>
        </div>
        <button
          onClick={() => handleOpenBuilder()}
          className="self-start sm:self-auto px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg flex items-center space-x-1.5 shadow-2xs"
        >
          <Plus className="w-4 h-4" />
          <span>Configure Recipe</span>
        </button>
      </div>

      {/* Recipes List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {recipes.map((recipe) => (
          <div key={recipe._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-3">
                <h3 className="font-bold text-slate-900 text-sm">{recipe.menuItemId?.name}</h3>
                <button
                  onClick={() => handleOpenBuilder(recipe)}
                  className="p-1 rounded-lg text-amber-600 hover:bg-amber-50"
                  title="Edit Recipe"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Ingredient Breakdown (Per Portion):
                </span>
                <div className="divide-y divide-slate-100">
                  {recipe.ingredients.map((ing, idx) => (
                    <div key={idx} className="py-1.5 flex items-center justify-between text-xs">
                      <span className="text-slate-800 font-medium">
                        {ing.ingredientId?.name || 'Raw Ingredient'}
                      </span>
                      <span className="font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded-md">
                        {ing.quantity} {ing.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {recipe.preparationInstructions && (
              <p className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-500 italic">
                {recipe.preparationInstructions}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Recipe Builder Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Recipe & Ingredient Mapper"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveRecipe} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Menu Item</label>
            <select
              value={selectedMenuItemId}
              onChange={(e) => setSelectedMenuItemId(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
            >
              {menuItems.map((m) => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold text-slate-700">Required Ingredients</label>
              <button
                type="button"
                onClick={handleAddIngredientRow}
                className="text-[11px] font-bold text-amber-600 hover:underline flex items-center space-x-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add Ingredient</span>
              </button>
            </div>

            <div className="space-y-2 max-h-52 overflow-y-auto custom-scrollbar">
              {recipeIngredients.map((row, idx) => (
                <div key={idx} className="flex items-center space-x-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                  <select
                    value={row.ingredientId}
                    onChange={(e) => handleUpdateRow(idx, 'ingredientId', e.target.value)}
                    className="flex-1 p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    {ingredients.map((ing) => (
                      <option key={ing._id} value={ing._id}>
                        {ing.name} ({ing.unit})
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    value={row.quantity}
                    onChange={(e) => handleUpdateRow(idx, 'quantity', Number(e.target.value))}
                    className="w-20 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                    placeholder="Qty"
                  />

                  <span className="text-[11px] font-bold text-slate-500 w-8">{row.unit}</span>

                  <button
                    type="button"
                    onClick={() => handleRemoveIngredientRow(idx)}
                    className="p-1 hover:bg-rose-100 text-rose-600 rounded-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Chef Prep Notes</label>
            <textarea
              rows="2"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              placeholder="e.g. Sauté aromatics for 5 mins before adding sauce..."
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-xs"
          >
            Save Recipe Configuration
          </button>
        </form>
      </Modal>
    </div>
  );
};