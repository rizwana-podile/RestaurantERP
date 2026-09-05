import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useRestaurant } from '../context/RestaurantContext';
import { useNotifications } from '../context/NotificationContext';
import { Modal, Badge, EmptyState } from '../components/common/CommonComponents';
import { BookOpen, Plus, Search, Edit2, Trash2, Power, Clock, Utensils } from 'lucide-react';

export const MenuPage = () => {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const [form, setForm] = useState({
    name: '',
    categoryId: '',
    description: '',
    price: '',
    isVegetarian: false,
    preparationTime: 15,
    spicyLevel: 'Medium',
    imageUrl: ''
  });

  const { formatPrice } = useRestaurant();
  const { showToast } = useNotifications();

  const fetchMenu = async () => {
    try {
      setLoading(true);
      const [itemRes, catRes] = await Promise.all([
        api.get('/menu/items'),
        api.get('/menu/categories')
      ]);
      if (itemRes.data.success) setItems(itemRes.data.data);
      if (catRes.data.success) setCategories(catRes.data.data);
    } catch (err) {
      showToast('Failed to load menu catalog', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const handleOpenAdd = () => {
    setEditItem(null);
    setForm({
      name: '',
      categoryId: categories[0]?._id || '',
      description: '',
      price: '',
      isVegetarian: false,
      preparationTime: 15,
      spicyLevel: 'Medium',
      imageUrl: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditItem(item);
    setForm({
      name: item.name,
      categoryId: item.categoryId?._id || item.categoryId,
      description: item.description,
      price: item.price,
      isVegetarian: item.isVegetarian,
      preparationTime: item.preparationTime,
      spicyLevel: item.spicyLevel || 'Medium',
      imageUrl: item.imageUrl || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editItem) {
        await api.put(`/menu/items/${editItem._id}`, form);
        showToast(`Updated ${form.name}`, 'success');
      } else {
        await api.post('/menu/items', form);
        showToast(`Added ${form.name} to menu`, 'success');
      }
      setIsModalOpen(false);
      fetchMenu();
    } catch (err) {
      showToast(err.response?.data?.message || 'Error saving menu item', 'error');
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      const res = await api.patch(`/menu/items/${item._id}/availability`);
      if (res.data.success) {
        showToast(res.data.message, 'info');
        fetchMenu();
      }
    } catch (err) {
      showToast('Failed to update availability', 'error');
    }
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`Delete dish "${item.name}"?`)) return;
    try {
      await api.delete(`/menu/items/${item._id}`);
      showToast(`Deleted ${item.name}`, 'success');
      fetchMenu();
    } catch (err) {
      showToast('Failed to delete item', 'error');
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesCat = selectedCat === 'ALL' || item.categoryId?._id === selectedCat;
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Menu & Catalog Management</h1>
          <p className="text-xs text-slate-500">Add dishes, configure pricing, availability, and dietary tags</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="self-start sm:self-auto px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg flex items-center space-x-1.5 shadow-2xs"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Dish</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search dishes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-500 focus:bg-white"
          />
        </div>

        {/* Categories Tab Bar */}
        <div className="flex items-center space-x-1 overflow-x-auto w-full sm:w-auto custom-scrollbar">
          <button
            onClick={() => setSelectedCat('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCat === 'ALL'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Dishes ({items.length})
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              onClick={() => setSelectedCat(c._id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCat === c._id
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c.icon} {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredItems.map((item) => (
          <div
            key={item._id}
            className={`bg-white rounded-2xl border shadow-sm p-4 flex flex-col justify-between hover:shadow-md transition-all ${
              item.isAvailable ? 'border-slate-200' : 'border-slate-200 opacity-60 bg-slate-50/70'
            }`}
          >
            <div>
              <div className="relative h-32 w-full rounded-xl overflow-hidden bg-slate-100 mb-3">
                <img
                  src={item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400'}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
                <span
                  className={`absolute top-2 right-2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-xs ${
                    item.isVegetarian ? 'bg-emerald-500' : 'bg-rose-600'
                  }`}
                  title={item.isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
                />
              </div>

              <div className="flex items-start justify-between gap-1">
                <h3 className="font-bold text-slate-900 text-xs line-clamp-1">{item.name}</h3>
                <span className="font-extrabold text-slate-900 text-xs shrink-0">{formatPrice(item.price)}</span>
              </div>
              <p className="text-[10px] text-slate-500 line-clamp-2 mt-1">{item.description}</p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-1.5 text-slate-500 text-[10px]">
                <Clock className="w-3 h-3" />
                <span>{item.preparationTime}m</span>
                <span className="text-slate-300">|</span>
                <span className="text-amber-600 font-semibold">{item.spicyLevel}</span>
              </div>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => handleToggleAvailability(item)}
                  className={`p-1.5 rounded-lg text-xs font-semibold ${
                    item.isAvailable ? 'text-emerald-700 hover:bg-emerald-50' : 'text-slate-400 hover:bg-slate-200'
                  }`}
                  title={item.isAvailable ? 'Click to make Unavailable' : 'Click to make Available'}
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleOpenEdit(item)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDeleteItem(item)}
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Dish Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editItem ? `Edit: ${editItem.name}` : 'Add New Menu Item'}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Dish Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              placeholder="e.g. Truffle Mushroom Risotto"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Price ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows="2"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Prep Time (min)</label>
              <input
                type="number"
                min="1"
                value={form.preparationTime}
                onChange={(e) => setForm({ ...form, preparationTime: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Spicy Level</label>
              <select
                value={form.spicyLevel}
                onChange={(e) => setForm({ ...form, spicyLevel: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="Mild">Mild</option>
                <option value="Medium">Medium</option>
                <option value="Hot">Hot</option>
                <option value="Extra Hot">Extra Hot</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Image URL</label>
            <input
              type="url"
              placeholder="https://..."
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <label className="flex items-center space-x-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isVegetarian}
              onChange={(e) => setForm({ ...form, isVegetarian: e.target.checked })}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span className="font-semibold text-slate-700">Vegetarian Dish</span>
          </label>

          <button
            type="submit"
            className="w-full mt-2 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-xs"
          >
            {editItem ? 'Save Changes' : 'Create Dish'}
          </button>
        </form>
      </Modal>
    </div>
  );
};