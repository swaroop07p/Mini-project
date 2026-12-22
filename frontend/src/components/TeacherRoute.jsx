import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * Route guard strictly restricting access to authenticated users with role === 'teacher'.
 * Non-teacher accounts (student/user/etc.) are redirected back to /dashboard.
 */
export default function TeacherRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-full border-2 border-brand-600 border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Verifying faculty access...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user?.role !== 'teacher') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
