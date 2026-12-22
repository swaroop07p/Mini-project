import React from 'react';
import { NavLink } from 'react-router-dom';
import { ScrollText } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

/**
 * Sidebar navigation link rendered strictly when authenticated as role === 'teacher'.
 */
export function TeacherStudioNavItem({ onNavigate, collapsed = false }) {
  const { user } = useAuth();
  if (user?.role !== 'teacher') {
    return null;
  }

  return (
    <NavLink
      to="/paper-studio"
      onClick={onNavigate}
      title={collapsed ? 'Paper Studio' : undefined}
      aria-label="Paper Studio"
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
      <ScrollText className="w-4 h-4 shrink-0" aria-hidden="true" />
      {!collapsed && <span className="truncate">Paper Studio</span>}
    </NavLink>
  );
}
