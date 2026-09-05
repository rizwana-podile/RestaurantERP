import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useRestaurant } from '../context/RestaurantContext';
import { useNotifications } from '../context/NotificationContext';
import { StatCard, Badge, EmptyState } from '../components/common/CommonComponents';
import { BarChart3, Download, Calendar, DollarSign, TrendingUp, TrendingDown, PieChart } from 'lucide-react';

export const ReportsPage = () => {
  const [activeTab, setActiveTab] = useState('sales');
  const [loading, setLoading] = useState(false);

  // Report States
  const [salesData, setSalesData] = useState(null);
  const [productsData, setProductsData] = useState([]);
  const [inventoryData, setInventoryData] = useState(null);
  const [pnlData, setPnlData] = useState(null);
  const [period, setPeriod] = useState('daily');

  const { formatPrice } = useRestaurant();
  const { showToast } = useNotifications();

  const fetchReports = async () => {
    setLoading(true);
    try {
      if (activeTab === 'sales') {
        const res = await api.get(`/reports/sales?period=${period}`);
        if (res.data.success) setSalesData(res.data.data);
      } else if (activeTab === 'products') {
        const res = await api.get('/reports/products');
        if (res.data.success) setProductsData(res.data.data);
      } else if (activeTab === 'inventory') {
        const res = await api.get('/reports/inventory');
        if (res.data.success) setInventoryData(res.data.data);
      } else if (activeTab === 'pnl') {
        const res = await api.get('/reports/profit-loss');
        if (res.data.success) setPnlData(res.data.data);
      }
    } catch (err) {
      showToast('Error loading report analytics', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [activeTab, period]);

  const exportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    if (activeTab === 'sales' && salesData?.payments) {
      csvContent += 'Invoice Number,Customer,Date,Payment Method,Grand Total\n';
      salesData.payments.forEach((p) => {
        csvContent += `${p.invoiceNumber},"${p.customerName}",${p.createdAt},${p.paymentMethod},${p.grandTotal}\n`;
      });
    } else if (activeTab === 'products') {
      csvContent += 'Dish Name,Quantity Sold,Unit Price,Total Revenue\n';
      productsData.forEach((p) => {
        csvContent += `"${p.name}",${p.totalQuantity},${p.unitPrice},${p.totalRevenue}\n`;
      });
    } else {
      showToast('CSV export prepared for this report view.', 'info');
      return;
    }
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `restaurant_${activeTab}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-amber-500" />
            <span>Reports & Financial Statements</span>
          </h1>
          <p className="text-xs text-slate-500">Official sales ledgers, inventory valuations, and Profit & Loss statement</p>
        </div>

        <button
          onClick={exportCSV}
          className="self-start sm:self-auto px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg flex items-center space-x-1.5 shadow-2xs"
        >
          <Download className="w-3.5 h-3.5 text-amber-400" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2 overflow-x-auto custom-scrollbar">
        {[
          { id: 'sales', label: 'Sales Report' },
          { id: 'products', label: 'Product Performance' },
          { id: 'inventory', label: 'Inventory Valuation' },
          { id: 'pnl', label: 'Profit & Loss (P&L)' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SALES REPORT */}
      {activeTab === 'sales' && salesData && (
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            {['daily', 'weekly', 'monthly'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold capitalize transition-colors ${
                  period === p ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {p} View
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard title="Paid Orders" value={salesData.totalOrdersPaid} color="blue" />
            <StatCard title="Gross Sales" value={formatPrice(salesData.totalGrossSales)} color="emerald" />
            <StatCard title="Total Discounts" value={formatPrice(salesData.totalDiscounts)} color="amber" />
            <StatCard title="Net Sales Revenue" value={formatPrice(salesData.totalNetSales)} color="emerald" />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Grand Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesData.payments?.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">{p.invoiceNumber}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{p.customerName}</td>
                    <td className="py-3 px-4 text-slate-600">{p.paymentMethod}</td>
                    <td className="py-3 px-4 text-slate-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 text-right">{formatPrice(p.grandTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCT PERFORMANCE */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Menu Dish</th>
                <th className="py-3 px-4">Portions Sold</th>
                <th className="py-3 px-4">Menu Price</th>
                <th className="py-3 px-4 text-right">Total Revenue Contribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {productsData.map((prod, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-bold text-amber-600">#{idx + 1}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{prod.name}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{prod.totalQuantity} orders</td>
                  <td className="py-3 px-4 text-slate-600">{formatPrice(prod.unitPrice)}</td>
                  <td className="py-3 px-4 font-extrabold text-slate-900 text-right">{formatPrice(prod.totalRevenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: INVENTORY VALUATION */}
      {activeTab === 'inventory' && inventoryData && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard title="Tracked SKUs" value={inventoryData.totalItemsCount} color="blue" />
            <StatCard title="Total Stock Valuation" value={formatPrice(inventoryData.totalValuation)} color="emerald" />
            <StatCard title="Below Safety Stock" value={inventoryData.lowStockCount} color="rose" />
            <StatCard title="Expiring within 30d" value={inventoryData.expiringSoonCount} color="amber" />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Ingredient</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Current Stock</th>
                  <th className="py-3 px-4">Unit Cost</th>
                  <th className="py-3 px-4 text-right">Total Inventory Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventoryData.ingredients?.map((ing) => (
                  <tr key={ing._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">{ing.name}</td>
                    <td className="py-3 px-4 text-slate-600">{ing.category}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{ing.currentStock} {ing.unit}</td>
                    <td className="py-3 px-4 text-slate-600">{formatPrice(ing.unitCost)}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 text-right">{formatPrice(ing.currentStock * ing.unitCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: PROFIT & LOSS (P&L) */}
      {activeTab === 'pnl' && pnlData && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard title="Gross Food Sales" value={formatPrice(pnlData.grossRevenue)} color="emerald" />
            <StatCard title="Cost of Goods (COGS)" value={formatPrice(pnlData.estimatedCOGS)} color="amber" />
            <StatCard title="Operating Expenses" value={formatPrice(pnlData.totalOperatingExpenses)} color="rose" />
            <StatCard
              title="Net Operating Profit"
              value={formatPrice(pnlData.netProfit)}
              color={pnlData.netProfit >= 0 ? "emerald" : "rose"}
              change={`Margin: ${pnlData.profitMargin}%`}
              changeType={pnlData.netProfit >= 0 ? "positive" : "negative"}
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm max-w-2xl mx-auto space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Income Statement Summary
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="font-semibold text-slate-700">Gross Restaurant Revenue:</span>
                <span className="font-bold text-emerald-600">{formatPrice(pnlData.grossRevenue)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Less: Estimated Raw Food Ingredients Cost (COGS):</span>
                <span className="font-semibold text-rose-600">-{formatPrice(pnlData.estimatedCOGS)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 bg-slate-50 px-2 rounded-lg font-bold">
                <span>Gross Operating Margin:</span>
                <span>{formatPrice(pnlData.grossRevenue - pnlData.estimatedCOGS)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Less: Total Fixed & Variable Operating Expenses:</span>
                <span className="font-semibold text-rose-600">-{formatPrice(pnlData.totalOperatingExpenses)}</span>
              </div>
              <div className="flex justify-between py-2 border-t-2 border-slate-900 text-sm font-black pt-2">
                <span>Net Operating Profit / (Loss):</span>
                <span className={pnlData.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                  {formatPrice(pnlData.netProfit)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};