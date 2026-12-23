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
        `relative flex items-center rounded-xl text-sm font-medium transition-all duration-150 ${
          collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3.5 py-2.5'
        } ${
          isActive
            ? 'bg-gradient-to-r from-brand-500/15 to-indigo-500/5 text-brand-700 dark:from-indigo-500/20 dark:to-cyan-500/10 dark:text-indigo-200 font-semibold border border-brand-300/60 dark:border-indigo-400/30 shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/90 dark:hover:bg-slate-800/55 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && !collapsed && (
            <span className="w-1 h-5 rounded-full bg-gradient-to-b from-brand-500 to-teal-400 shrink-0" />
          )}
          <ScrollText className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="truncate">Paper Studio</span>}
        </>
      )}
    </NavLink>
  );
}
