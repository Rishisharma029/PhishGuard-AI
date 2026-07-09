import React, { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  ShieldAlert, LayoutDashboard, ShieldCheck, BarChart3, 
  History, FileText, Terminal, Settings, LogOut, Menu, 
  X, Bell
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/authStore';
import { useUIStore } from '@/lib/uiStore';
import { Badge } from '@/components/ui/Badge';

export const DashboardLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { 
    sidebarOpen, toggleSidebar, notifications, 
    markAllAsRead, clearNotifications 
  } = useUIStore();
  
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: 'Scanner', path: '/scanner', icon: <ShieldCheck className="h-5 w-5" /> },
    { label: 'Analytics', path: '/analytics', icon: <BarChart3 className="h-5 w-5" /> },
    { label: 'Scan History', path: '/history', icon: <History className="h-5 w-5" /> },
    { label: 'Reports Panel', path: '/reports', icon: <FileText className="h-5 w-5" /> },
  ];

  // Admin link only shown to administrator role
  const isAdmin = user?.role === 'admin';

  return (
    <div className="min-h-screen bg-bg-base text-slate-100 flex relative overflow-hidden">
      {/* Background Visuals */}
      <div className="absolute top-[-30%] right-[-10%] w-[60%] h-[60%] rounded-full bg-primary/5 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-accent/5 blur-[150px] pointer-events-none" />

      {/* ---------------- SIDEBAR ---------------- */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-30 w-64 bg-card-bg border-r border-slate-800 transition-all duration-300 flex flex-col justify-between shrink-0 transform ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:w-20 md:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-6">
          {/* Logo Header */}
          <div className="h-16 border-b border-slate-800/80 px-6 flex items-center justify-between">
            <Link to="/dashboard" className="flex items-center gap-2.5">
              <ShieldAlert className="h-6 w-6 text-accent shrink-0" />
              {(!sidebarOpen ? false : true) && (
                <span className="text-sm font-extrabold text-slate-100 tracking-wider">PHISHGUARD AI</span>
              )}
            </Link>
            <button onClick={toggleSidebar} className="md:hidden text-slate-400 hover:text-slate-200">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="px-4 flex flex-col gap-1.5">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group ${
                    isActive
                      ? 'bg-primary text-white shadow-lg shadow-primary/10'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  <span className={`shrink-0 transition-transform ${!isActive && 'group-hover:scale-110'}`}>
                    {item.icon}
                  </span>
                  {sidebarOpen && <span>{item.label}</span>}
                </Link>
              );
            })}

            {/* Admin Console Route */}
            {isAdmin && (
              <Link
                to="/admin"
                className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group ${
                  location.pathname === '/admin'
                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/10'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <span className={`shrink-0 transition-transform group-hover:scale-110`}>
                  <Terminal className="h-5 w-5 text-amber-500 group-hover:text-white" />
                </span>
                {sidebarOpen && <span>Admin Console</span>}
              </Link>
            )}
          </nav>
        </div>

        {/* Footer settings & profile */}
        <div className="border-t border-slate-800/80 p-4 flex flex-col gap-1.5 bg-slate-900/10">
          <Link
            to="/settings"
            className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
              location.pathname === '/settings'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            }`}
          >
            <Settings className="h-5 w-5 shrink-0" />
            {sidebarOpen && <span>Settings</span>}
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-danger/80 hover:bg-danger/5 hover:text-danger transition-all duration-200 cursor-pointer text-left w-full"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {sidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ---------------- MAIN SHELL ---------------- */}
      <div
        className={`grow min-h-screen transition-all duration-300 flex flex-col ${
          sidebarOpen ? 'md:pl-64' : 'md:pl-20'
        }`}
      >
        {/* Header toolbar */}
        <header className="h-16 border-b border-slate-800/80 bg-card-bg/60 backdrop-blur-md sticky top-0 z-20 px-6 flex items-center justify-between select-none">
          <div className="flex items-center gap-4">
            <button
              onClick={toggleSidebar}
              className="p-1.5 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-900/60 text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-sm font-black text-slate-200 tracking-wider">
              {location.pathname.substring(1).toUpperCase() || 'DASHBOARD'}
            </h1>
          </div>

          <div className="flex items-center gap-3 relative">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 rounded-xl border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-all cursor-pointer"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-danger animate-pulse" />
                )}
              </button>

              {/* Notification Center Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-4 z-40 flex flex-col gap-3.5 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                      Threat Intelligence Feed
                      {unreadNotificationsCount > 0 && (
                        <Badge variant="danger">{unreadNotificationsCount}</Badge>
                      )}
                    </span>
                    <div className="flex gap-2">
                      <button onClick={markAllAsRead} className="text-[10px] font-semibold text-primary hover:underline">
                        Read All
                      </button>
                      <button onClick={clearNotifications} className="text-[10px] font-semibold text-slate-500 hover:underline">
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 max-h-60 overflow-y-auto no-scrollbar">
                    {notifications.length === 0 ? (
                      <span className="text-xs text-slate-500 text-center py-4">No active threat feeds</span>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-xl border transition-all ${
                            n.read 
                              ? 'bg-slate-900/20 border-slate-800/60' 
                              : 'bg-primary/5 border-primary/20'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-1">
                            <span className="text-[11px] font-bold text-slate-200">{n.title}</span>
                            <span className="text-[9px] text-slate-500">{new Date(n.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/60 hover:bg-slate-900 transition-all cursor-pointer"
              >
                <img
                  src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'}
                  alt="avatar"
                  className="h-6.5 w-6.5 rounded-lg border border-slate-700"
                />
                {sidebarOpen && (
                  <div className="flex flex-col items-start leading-none pr-1">
                    <span className="text-xs font-bold text-slate-200">{user?.name}</span>
                    <span className="text-[9px] text-slate-500 font-bold uppercase mt-0.5">{user?.role}</span>
                  </div>
                )}
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-3 w-56 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-2.5 z-40 flex flex-col gap-1 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3.5 py-2.5 border-b border-slate-800 flex flex-col leading-tight select-none">
                    <span className="text-xs font-bold text-slate-200">{user?.name}</span>
                    <span className="text-[10px] text-slate-400 truncate mt-0.5">{user?.email}</span>
                  </div>
                  <Link
                    to="/settings"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition-all"
                  >
                    <Settings className="h-4 w-4" />
                    Account Settings
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-danger/80 hover:bg-danger/5 hover:text-danger transition-all w-full text-left cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic page container */}
        <main className="p-6 grow flex flex-col gap-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
