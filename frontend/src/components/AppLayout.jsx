import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookMarked,
  BrainCircuit,
  FileText,
  FlaskConical,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { TeacherStudioNavItem } from './paper-studio/TeacherNavExtras';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/analyze', label: 'Single Analyzer', icon: Search },
  { to: '/paper-analyzer', label: 'Paper & Batch Analyzer', icon: FileText },
  { to: '/analytics', label: 'Assessment Analytics', icon: BarChart3 },
  { to: '/lab', label: 'Cognitive Intelligence Lab', icon: FlaskConical },
  { to: '/model-insights', label: 'Model Insights & Domains', icon: BrainCircuit },
  { to: '/question-bank', label: 'Question Bank', icon: BookMarked },
  { to: '/history', label: 'History & Review Queue', icon: History },
  { to: '/settings', label: 'Settings & Status', icon: Settings },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('qis_sidebar_collapsed_v1') === 'true';
    } catch {
      return false;
    }
  });
  const navigate = useNavigate();

  const handleToggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('qis_sidebar_collapsed_v1', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const NavContent = ({ collapsed = false }) => (
    <div className="flex flex-col h-full">
      <div
        className={`py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        {!collapsed && (
          <Link to="/" className="flex items-center gap-2.5 group min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-600 to-teal-500 flex items-center justify-center text-white shadow-sm shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white leading-none truncate">
                QIS Studio
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Bloom &amp; Academic AI
              </div>
            </div>
          </Link>
        )}

        {/* ChatGPT/Claude-style Desktop Sidebar Collapse Toggle (laptop/desktop only) */}
        <button
          type="button"
          onClick={handleToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar to icons'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>

        {/* Mobile Drawer Close */}
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation drawer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav
        className={`flex-1 overflow-y-auto py-3 space-y-1 ${collapsed ? 'px-2' : 'px-3'}`}
        aria-label="Workspace navigation"
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <React.Fragment key={to}>
            <NavLink
              to={to}
              onClick={() => setSidebarOpen(false)}
              title={collapsed ? label : undefined}
              aria-label={label}
              className={({ isActive }) =>
                `flex items-center rounded-xl text-sm font-medium transition-all ${
                  collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3.5 py-2.5'
                } ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 font-semibold shadow-sm border border-brand-200/70 dark:border-brand-800/70'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
            {to === '/paper-analyzer' && (
              <TeacherStudioNavItem collapsed={collapsed} onNavigate={() => setSidebarOpen(false)} />
            )}
          </React.Fragment>
        ))}
      </nav>

      <div className={`border-t border-slate-200/80 dark:border-slate-800 space-y-2 ${collapsed ? 'p-2' : 'p-3'}`}>
        {collapsed ? (
          <div
            title={`${user?.name || 'User'} · ${user?.role || 'Teacher'}`}
            className="w-9 h-9 mx-auto rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold uppercase"
          >
            {user?.name?.[0] || 'U'}
          </div>
        ) : (
          <div className="px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold shrink-0 uppercase">
              {user?.name?.[0] || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {user?.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 capitalize truncate">
                {user?.role || 'Teacher'} · Verified
              </div>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? 'Sign Out' : undefined}
          aria-label="Sign Out"
          className={`w-full flex items-center justify-center rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors ${
            collapsed ? 'p-2.5' : 'gap-2 px-3 py-2'
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      {/* Desktop Fixed / Collapsible Icon-Rail Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <NavContent collapsed={sidebarCollapsed} />
      </aside>

      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full shadow-2xl z-10">
            <NavContent collapsed={false} />
          </aside>
        </div>
      )}

      {/* Main Content Area (Full fluid width with even padding across all pages) */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-13 py-2 px-3 sm:px-5 border-b border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 hidden sm:inline">
              Question Intelligence System · Engineering Assessment Analytics
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/" className="btn-ghost text-xs">
              Public Home
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full px-3 sm:px-4 lg:px-5 py-3 sm:py-4 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
