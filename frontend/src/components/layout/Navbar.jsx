import React, { useState, useEffect } from 'react';
import { useAuth, DEMO_USERS } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { Menu, Bell, RefreshCw, CheckCircle, ChevronDown, Sparkles } from 'lucide-react';
import api from '../../services/api';

export const Navbar = ({ toggleSidebar }) => {
  const { user, demoLogin } = useAuth();
  const { notifications, unreadCount, markAllRead, showToast } = useNotifications();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [time, setTime] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const [isReseeding, setIsReseeding] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleRoleSwitch = async (roleName) => {
    try {
      await demoLogin(roleName);
      setShowRoleMenu(false);
      showToast(`Switched active profile to ${roleName}`, 'success');
    } catch (err) {
      showToast(`Failed to switch role: ${err.message}`, 'error');
    }
  };

  const handleReseed = async () => {
    if (!window.confirm('Reset database to original demo dataset?')) return;
    setIsReseeding(true);
    try {
      await api.post('/reseed');
      showToast('Database reset and demo data re-seeded successfully!', 'success');
      setTimeout(() => window.location.reload(), 800);
    } catch (err) {
      showToast('Failed to reseed database.', 'error');
    } finally {
      setIsReseeding(false);
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-20 flex items-center justify-between px-4 lg:px-8 shadow-sm">
      {/* Left side: Hamburger & Title */}
      <div className="flex items-center space-x-4">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden focus:outline-none"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center space-x-2 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Live Branch: <strong>Downtown Flagship</strong></span>
          <span className="text-slate-300">|</span>
          <span>{time}</span>
        </div>
      </div>

      {/* Right side: Quick Role Switcher, Reseed, Notifications, Profile */}
      <div className="flex items-center space-x-3">
        {/* Quick Role Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowRoleMenu(!showRoleMenu)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 text-xs font-semibold transition-colors"
            title="Switch roles to test permissions"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Role: {user?.role}</span>
            <ChevronDown className="w-3.5 h-3.5 text-amber-700" />
          </button>

          {showRoleMenu && (
            <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 border-b border-slate-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Quick Demo Role Switcher
                </p>
              </div>
              <div className="max-h-72 overflow-y-auto py-1">
                {Object.keys(DEMO_USERS).map((roleName) => (
                  <button
                    key={roleName}
                    onClick={() => handleRoleSwitch(roleName)}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-amber-50/70 transition-colors ${
                      user?.role === roleName ? 'font-bold text-amber-900 bg-amber-50' : 'text-slate-700'
                    }`}
                  >
                    <span>{roleName}</span>
                    {user?.role === roleName && <CheckCircle className="w-3.5 h-3.5 text-amber-600" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Reseed Button */}
        <button
          onClick={handleReseed}
          disabled={isReseeding}
          className="hidden md:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-medium border border-slate-200 transition-colors disabled:opacity-50"
          title="Reset sample data"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isReseeding ? 'animate-spin' : ''}`} />
          <span>Reset Demo</span>
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 relative focus:outline-none"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Operational Alerts</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-[11px] text-amber-600 hover:underline font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">No new alerts</div>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <div key={n._id} className={`p-3 text-xs ${n.isRead ? 'bg-white' : 'bg-amber-50/40'}`}>
                      <p className="font-semibold text-slate-800">{n.title}</p>
                      <p className="text-slate-600 mt-0.5">{n.message}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};