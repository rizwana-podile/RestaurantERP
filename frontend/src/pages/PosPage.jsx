import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useRestaurant } from '../context/RestaurantContext';
import { useNotifications } from '../context/NotificationContext';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  UtensilsCrossed,
  Grid,
  Send,
  CreditCard,
  CheckCircle,
  Tag
} from 'lucide-react';

export const PosPage = () => {
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  // Cart State
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState('Dine-in');
  const [selectedTableId, setSelectedTableId] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in Guest');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discountType, setDiscountType] = useState('Percentage');
  const [discountValue, setDiscountValue] = useState(0);
  const [kitchenNotes, setKitchenNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { formatPrice, restaurant } = useRestaurant();
  const { showToast } = useNotifications();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [catRes, itemRes, tableRes] = await Promise.all([
          api.get('/menu/categories'),
          api.get('/menu/items?isAvailable=true'),
          api.get('/tables')
        ]);
        if (catRes.data.success) setCategories(catRes.data.data);
        if (itemRes.data.success) setMenuItems(itemRes.data.data);
        if (tableRes.data.success) setTables(tableRes.data.data);
      } catch (err) {
        showToast('Error loading POS inventory', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Cart Operations
  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.menuItemId === item._id);
      if (existing) {
        return prev.map((i) =>
          i.menuItemId === item._id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          menuItemId: item._id,
          name: item.name,
          price: item.price,
          quantity: 1,
          notes: ''
        }
      ];
    });
  };

  const updateQuantity = (itemId, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.menuItemId === itemId) {
            const newQty = i.quantity + delta;
            return newQty > 0 ? { ...i, quantity: newQty } : null;
          }
          return i;
        })
        .filter(Boolean)
    );
  };

  const removeItem = (itemId) => {
    setCart((prev) => prev.filter((i) => i.menuItemId !== itemId));
  };

  // Financial Calculations
  const subtotal = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
  let discountAmount = 0;
  if (discountType === 'Percentage') {
    discountAmount = (subtotal * Math.min(Number(discountValue) || 0, 100)) / 100;
  } else {
    discountAmount = Math.min(Number(discountValue) || 0, subtotal);
  }
  const taxable = Math.max(subtotal - discountAmount, 0);
  const taxRate = restaurant?.taxPercentage || 5;
  const taxAmount = (taxable * taxRate) / 100;
  const grandTotal = Math.round((taxable + taxAmount) * 100) / 100;

  // Filtered Menu Items
  const filteredItems = menuItems.filter((item) => {
    const matchesCat = selectedCategory === 'ALL' || item.categoryId?._id === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesVeg = !vegOnly || item.isVegetarian;
    return matchesCat && matchesSearch && matchesVeg;
  });

  const handlePlaceOrder = async (directPay = false) => {
    if (cart.length === 0) {
      showToast('Cart is empty. Please select menu items.', 'warning');
      return;
    }
    if (orderType === 'Dine-in' && !selectedTableId) {
      showToast('Please select a dining table for Dine-in orders.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        orderType,
        tableId: orderType === 'Dine-in' ? selectedTableId : null,
        customerName: customerName.trim() || 'Walk-in Guest',
        customerPhone: customerPhone.trim(),
        items: cart,
        discountType,
        discountValue: Number(discountValue) || 0,
        taxPercentage: taxRate,
        kitchenNotes
      };

      const res = await api.post('/orders', payload);
      if (res.data.success) {
        const order = res.data.data;
        showToast(`Order ${order.orderNumber} placed & sent to kitchen!`, 'success');

        if (directPay) {
          // Direct settle payment
          const payRes = await api.post('/billing/pay', {
            orderId: order._id,
            paymentMethod: 'Cash'
          });
          if (payRes.data.success) {
            showToast(`Invoice ${payRes.data.data.invoiceNumber} paid & generated!`, 'success');
          }
        }

        // Reset Cart
        setCart([]);
        setKitchenNotes('');
        setSelectedTableId('');
        setCustomerName('Walk-in Guest');
        setCustomerPhone('');
        setDiscountValue(0);

        // Refresh tables to show new occupancy
        const tableRes = await api.get('/tables');
        if (tableRes.data.success) setTables(tableRes.data.data);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-[calc(100vh-6.5rem)] flex flex-col lg:flex-row gap-5">
      {/* Left: Menu & Categories */}
      <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm p-4 overflow-hidden">
        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 pb-3 border-b border-slate-100">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search dishes by name or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-500 focus:bg-white transition-colors"
            />
          </div>

          <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer select-none bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              checked={vegOnly}
              onChange={(e) => setVegOnly(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
            />
            <span className="flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Pure Veg Only</span>
            </span>
          </label>
        </div>

        {/* Categories Tab Bar */}
        <div className="flex items-center space-x-2 py-3 overflow-x-auto custom-scrollbar shrink-0">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedCategory === 'ALL'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Catalog
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              onClick={() => setSelectedCategory(c._id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                selectedCategory === c._id
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{c.icon}</span>
              <span>{c.name}</span>
            </button>
          ))}
        </div>

        {/* Menu Items Grid */}
        <div className="flex-1 overflow-y-auto pt-2 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 custom-scrollbar">
          {filteredItems.map((item) => {
            const inCart = cart.find((i) => i.menuItemId === item._id);
            return (
              <div
                key={item._id}
                onClick={() => addToCart(item)}
                className={`group bg-white rounded-xl border p-3 flex flex-col justify-between hover:shadow-md cursor-pointer transition-all relative overflow-hidden ${
                  inCart ? 'border-amber-500 ring-1 ring-amber-500 bg-amber-50/20' : 'border-slate-200 hover:border-amber-400'
                }`}
              >
                {/* Image & Veg Indicator */}
                <div className="relative h-28 w-full rounded-lg overflow-hidden bg-slate-100 mb-2">
                  <img
                    src={item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400'}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <span
                    className={`absolute top-2 right-2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-xs ${
                      item.isVegetarian ? 'bg-emerald-500' : 'bg-rose-600'
                    }`}
                    title={item.isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
                  />
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{item.name}</h4>
                  <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{item.description}</p>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{formatPrice(item.price)}</span>
                  <span className="text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
                    {inCart ? `${inCart.quantity} in cart` : '+ Add'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Cart & Order Submission */}
      <div className="w-full lg:w-96 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col justify-between shrink-0">
        <div>
          {/* Order Header */}
          <div className="pb-3 border-b border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <UtensilsCrossed className="w-4 h-4 text-amber-500" />
                <span>Active Order Ticket</span>
              </h3>
              <span className="text-xs text-slate-500 font-medium">{cart.length} unique items</span>
            </div>

            {/* Order Type Toggle */}
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
              {['Dine-in', 'Takeaway', 'Delivery'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setOrderType(type)}
                  className={`py-1 text-[11px] font-bold rounded-lg transition-colors ${
                    orderType === type
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* Table Selector (If Dine-in) */}
            {orderType === 'Dine-in' && (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Select Dine-In Table
                </label>
                <select
                  value={selectedTableId}
                  onChange={(e) => setSelectedTableId(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-amber-500"
                >
                  <option value="">-- Choose Dining Table --</option>
                  {tables.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.tableNumber} ({t.section} - {t.capacity} seats) - [{t.status}]
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Customer Inputs */}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Guest Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                placeholder="Phone (Optional)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Cart Items List */}
          <div className="h-44 sm:h-52 overflow-y-auto py-2 divide-y divide-slate-100 custom-scrollbar">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs text-center p-4">
                <span>Select menu items to populate this order ticket</span>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.menuItemId} className="py-2 flex items-center justify-between text-xs">
                  <div className="flex-1 pr-2">
                    <p className="font-semibold text-slate-800 truncate">{item.name}</p>
                    <span className="text-[10px] text-slate-500">
                      {formatPrice(item.price)} each
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => updateQuantity(item.menuItemId, -1)}
                      className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-bold text-slate-900">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.menuItemId, 1)}
                      className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => removeItem(item.menuItemId)}
                      className="p-1 rounded-md hover:bg-rose-50 text-rose-500 ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Calculation Summary & Actions */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          {/* Discount Field */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 flex items-center space-x-1">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              <span>Discount ({discountType === 'Percentage' ? '%' : '$'}):</span>
            </span>
            <div className="flex items-center space-x-1 w-28">
              <input
                type="number"
                min="0"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full text-right p-1 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
              <button
                type="button"
                onClick={() => setDiscountType(discountType === 'Percentage' ? 'Flat' : 'Percentage')}
                className="px-1.5 py-1 bg-slate-200 rounded-lg text-[10px] font-bold text-slate-700"
              >
                {discountType === 'Percentage' ? '%' : '$'}
              </button>
            </div>
          </div>

          <div className="space-y-1 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-semibold text-slate-800">{formatPrice(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount:</span>
                <span>-{formatPrice(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Tax ({taxRate}%):</span>
              <span className="font-semibold text-slate-800">{formatPrice(taxAmount)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-100">
              <span>Grand Total:</span>
              <span className="text-amber-600">{formatPrice(grandTotal)}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              onClick={() => handlePlaceOrder(false)}
              disabled={submitting || cart.length === 0}
              className="py-2.5 px-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-sm transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send to Kitchen</span>
            </button>
            <button
              onClick={() => handlePlaceOrder(true)}
              disabled={submitting || cart.length === 0}
              className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-sm transition-colors disabled:opacity-50"
            >
              <CreditCard className="w-3.5 h-3.5 text-amber-400" />
              <span>Quick Pay & Bill</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};