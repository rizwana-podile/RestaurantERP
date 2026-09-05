import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useRestaurant } from '../context/RestaurantContext';
import { StatCard, Badge, EmptyState } from '../components/common/CommonComponents';
import {
  DollarSign,
  ShoppingBag,
  Grid,
  AlertTriangle,
  TrendingUp,
  Receipt,
  ArrowUpRight,
  Clock,
  Sparkles
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { formatPrice } = useRestaurant();

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard');
      if (res.data.success) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const { summary, revenueChart, popularItems, recentOrders, recentPayments, inventoryAlerts } = data;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">Operations Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">Live restaurant telemetry and financial performance</p>
        </div>
        <button
          onClick={fetchDashboard}
          className="self-start sm:self-auto px-3 py-1.5 bg-white border border-slate-200 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors flex items-center space-x-1.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Refresh Live KPIs</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          title="Today's Gross Sales"
          value={formatPrice(summary.todaySales)}
          icon={DollarSign}
          color="emerald"
          change={`${summary.completedOrdersCount} orders`}
          changeType="positive"
        />
        <StatCard
          title="Today's Orders"
          value={summary.todayOrders}
          icon={ShoppingBag}
          color="blue"
          change={`${summary.pendingOrdersCount} in kitchen`}
          changeType="positive"
        />
        <StatCard
          title="Today's Net Sales"
          value={formatPrice(summary.netSales)}
          icon={TrendingUp}
          color="amber"
          change={`Exp: ${formatPrice(summary.todayExpenses)}`}
        />
        <StatCard
          title="Table Occupancy"
          value={`${summary.occupiedTables} / ${summary.totalTables}`}
          icon={Grid}
          color="purple"
          change={`${summary.availableTables} available`}
          changeType="positive"
        />
        <StatCard
          title="Stock Alerts"
          value={summary.lowStockCount}
          icon={AlertTriangle}
          color="rose"
          change={summary.lowStockCount > 0 ? "Requires order" : "Optimal"}
          changeType={summary.lowStockCount > 0 ? "negative" : "positive"}
        />
      </div>

      {/* Charts & Popular Items Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Trend Chart */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">7-Day Revenue Performance</h2>
              <p className="text-[11px] text-slate-500">Daily receipts recorded by POS & cashiers</p>
            </div>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
              Live MongoDB Data
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChart}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  formatter={(value) => [`$${value}`, 'Revenue']}
                  labelFormatter={(label) => `Day: ${label}`}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#d97706" strokeWidth={2.5} fillOpacity={1} fill="url(#revenueGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Popular Dishes */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <h2 className="text-sm font-bold text-slate-900 mb-1">Top Selling Items</h2>
          <p className="text-[11px] text-slate-500 mb-4">Highest volume items based on completed orders</p>
          <div className="flex-1 space-y-3 overflow-y-auto">
            {popularItems.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No order sales recorded yet.</p>
            ) : (
              popularItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center space-x-3 overflow-hidden">
                    <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-slate-800 truncate">{item.name}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-slate-900">{item.count} sold</span>
                    <span className="block text-[10px] text-slate-500">{formatPrice(item.revenue)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Orders & Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders Queue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Recent Orders</h2>
            <a href="/orders" className="text-xs text-amber-600 hover:underline font-semibold flex items-center space-x-1">
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                <tr>
                  <th className="pb-2 font-semibold">Order #</th>
                  <th className="pb-2 font-semibold">Type/Table</th>
                  <th className="pb-2 font-semibold">Items</th>
                  <th className="pb-2 font-semibold">Status</th>
                  <th className="pb-2 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 font-bold text-slate-800">{order.orderNumber}</td>
                    <td className="py-2.5 text-slate-600">
                      {order.tableId ? `Table ${order.tableId.tableNumber}` : order.orderType}
                    </td>
                    <td className="py-2.5 text-slate-600">{order.items?.length || 0} items</td>
                    <td className="py-2.5">
                      <Badge variant={
                        order.orderStatus === 'Completed' ? 'success' :
                        order.orderStatus === 'Ready' ? 'warning' :
                        order.orderStatus === 'Preparing' ? 'info' : 'neutral'
                      }>
                        {order.orderStatus}
                      </Badge>
                    </td>
                    <td className="py-2.5 font-bold text-slate-900 text-right">{formatPrice(order.grandTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Inventory Critical Thresholds</h2>
            <a href="/inventory" className="text-xs text-amber-600 hover:underline font-semibold flex items-center space-x-1">
              <span>Restock</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
          <div className="flex-1 space-y-2.5">
            {inventoryAlerts.length === 0 ? (
              <div className="p-6 text-center text-xs text-emerald-600 bg-emerald-50 rounded-xl">
                ✓ All inventory items are currently above their safety thresholds.
              </div>
            ) : (
              inventoryAlerts.map((alert) => (
                <div key={alert.id} className="p-3 rounded-xl bg-rose-50/60 border border-rose-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-rose-950">{alert.name}</span>
                    <span className="block text-[10px] text-rose-600">SKU: {alert.sku}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-rose-700">
                      {alert.currentStock} {alert.unit}
                    </span>
                    <span className="block text-[10px] text-slate-500">Min: {alert.minStockLevel} {alert.unit}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};