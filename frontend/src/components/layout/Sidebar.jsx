import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useRestaurant } from '../../context/RestaurantContext';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Receipt,
  ChefHat,
  Grid,
  CalendarCheck,
  BookOpen,
  Boxes,
  Scroll,
  Truck,
  ShoppingBag,
  CreditCard,
  DollarSign,
  Users,
  UserCheck,
  Clock,
  BarChart3,
  ShieldCheck,
  Settings,
  LogOut,
  Bell
} from 'lucide-react';

export const Sidebar = ({ isOpen, setIsOpen }) => {
  const { user, logout, hasRole } = useAuth();
  const { restaurant } = useRestaurant();

  const navSections = [
    {
      title: 'Operations',
      items: [
        { label: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['Super Admin', 'Restaurant Manager', 'Cashier', 'Accountant', 'HR/Staff Manager'] },
        { label: 'POS Terminal', path: '/pos', icon: UtensilsCrossed, roles: ['Super Admin', 'Restaurant Manager', 'Cashier', 'Waiter'] },
        { label: 'Orders Queue', path: '/orders', icon: Receipt, roles: ['Super Admin', 'Restaurant Manager', 'Cashier', 'Waiter', 'Chef'] },
        { label: 'Kitchen KDS', path: '/kitchen', icon: ChefHat, roles: ['Super Admin', 'Restaurant Manager', 'Chef'] },
        { label: 'Floor & Tables', path: '/tables', icon: Grid, roles: ['Super Admin', 'Restaurant Manager', 'Waiter', 'Cashier'] },
        { label: 'Reservations', path: '/reservations', icon: CalendarCheck, roles: ['Super Admin', 'Restaurant Manager', 'Waiter', 'Cashier'] }
      ]
    },
    {
      title: 'Food & Menu',
      items: [
        { label: 'Menu Catalog', path: '/menu', icon: BookOpen, roles: ['Super Admin', 'Restaurant Manager', 'Chef'] },
        { label: 'Recipes & Prep', path: '/recipes', icon: Scroll, roles: ['Super Admin', 'Restaurant Manager', 'Chef', 'Inventory Manager'] }
      ]
    },
    {
      title: 'Inventory & Procurement',
      items: [
        { label: 'Stock Inventory', path: '/inventory', icon: Boxes, roles: ['Super Admin', 'Restaurant Manager', 'Inventory Manager', 'Chef', 'Accountant'] },
        { label: 'Suppliers', path: '/suppliers', icon: Truck, roles: ['Super Admin', 'Restaurant Manager', 'Inventory Manager'] },
        { label: 'Purchase Orders', path: '/purchases', icon: ShoppingBag, roles: ['Super Admin', 'Restaurant Manager', 'Inventory Manager', 'Accountant'] }
      ]
    },
    {
      title: 'Finance & CRM',
      items: [
        { label: 'Billing & Invoices', path: '/billing', icon: CreditCard, roles: ['Super Admin', 'Restaurant Manager', 'Cashier', 'Accountant'] },
        { label: 'Operating Expenses', path: '/expenses', icon: DollarSign, roles: ['Super Admin', 'Restaurant Manager', 'Accountant'] },
        { label: 'Customer Directory', path: '/customers', icon: Users, roles: ['Super Admin', 'Restaurant Manager', 'Cashier', 'Waiter'] }
      ]
    },
    {
      title: 'Staff Management',
      items: [
        { label: 'Employees', path: '/employees', icon: UserCheck, roles: ['Super Admin', 'Restaurant Manager', 'HR/Staff Manager'] },
        { label: 'Daily Attendance', path: '/attendance', icon: Clock, roles: ['Super Admin', 'Restaurant Manager', 'HR/Staff Manager'] }
      ]
    },
    {
      title: 'Insights & System',
      items: [
        { label: 'Reports & P&L', path: '/reports', icon: BarChart3, roles: ['Super Admin', 'Restaurant Manager', 'Accountant'] },
        { label: 'System Audit Logs', path: '/audit-logs', icon: ShieldCheck, roles: ['Super Admin', 'Restaurant Manager'] },
        { label: 'Settings', path: '/settings', icon: Settings, roles: ['Super Admin', 'Restaurant Manager'] }
      ]
    }
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 h-screen w-64 bg-slate-900 border-r border-slate-800 transition-transform duration-300 flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-5 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">{restaurant?.logo || '🍽️'}</span>
            <div className="overflow-hidden">
              <h1 className="text-sm font-bold text-white tracking-wide truncate">
                {restaurant?.name || 'Grand Spice ERP'}
              </h1>
              <p className="text-[11px] text-amber-400 font-medium uppercase tracking-wider">
                Restaurant ERP
              </p>
            </div>
          </div>
        </div>

        {/* User Card */}
        <div className="p-4 mx-3 my-2 rounded-xl bg-slate-800/60 border border-slate-700/50 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-brand-500 text-white font-bold flex items-center justify-center text-sm shadow-md">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="overflow-hidden flex-1">
            <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
            <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {user?.role}
            </span>
          </div>
        </div>

        {/* Navigation items */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-5 custom-scrollbar">
          {navSections.map((section, idx) => {
            const filteredItems = section.items.filter((item) => hasRole(...item.roles));
            if (filteredItems.length === 0) return null;

            return (
              <div key={idx} className="space-y-1">
                <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {section.title}
                </p>
                {filteredItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Footer Logout */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/40">
          <button
            onClick={logout}
            className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};