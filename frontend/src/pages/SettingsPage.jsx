import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, Moon, Server, Settings, Shield, Sun } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { publicApi } from '../services/api';

export default function SettingsPage() {
  const { user, capabilities } = useAuth();
  const { theme, setTheme } = useTheme();
  const [health, setHealth] = useState(null);

  useEffect(() => {
    publicApi.getHealth().then(setHealth).catch(() => {});
  }, []);

  return (
    <div className="space-y-6 w-full animate-fadeIn">
      <div className="page-banner flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-600 to-teal-500 flex items-center justify-center text-white shadow-glow shrink-0">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Profile, Preferences &amp; System Health
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Inspect your account credentials, theme appearance, ML model engine status, and database connectivity.
          </p>
        </div>
      </div>

      {/* User Profile */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-brand-600" />
          Account Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="surface-muted p-3.5">
            <div className="text-slate-500">Full Name</div>
            <div className="font-bold text-slate-900 dark:text-white mt-0.5 text-sm">{user?.name}</div>
          </div>
          <div className="surface-muted p-3.5">
            <div className="text-slate-500">Email</div>
            <div className="font-bold text-slate-900 dark:text-white mt-0.5 text-sm">{user?.email}</div>
          </div>
          <div className="surface-muted p-3.5">
            <div className="text-slate-500">Role / Capability</div>
            <div className="font-bold text-brand-600 dark:text-brand-400 capitalize mt-0.5 text-sm">{user?.role}</div>
          </div>
          <div className="surface-muted p-3.5">
            <div className="text-slate-500">Account ID</div>
            <div className="font-mono text-slate-700 dark:text-slate-300 mt-0.5">{user?.id}</div>
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Interface Theme
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
              theme === 'light'
                ? 'border-brand-600 bg-brand-50/80 text-brand-800 shadow-sm'
                : 'border-slate-300 dark:border-slate-700/75 text-slate-600 dark:text-slate-300 hover:border-slate-400'
            }`}
          >
            <Sun className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <div className="text-xs font-bold">Crisp Light</div>
              <div className="text-[11px] opacity-75">High-clarity pearl surface</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
              theme === 'dark'
                ? 'border-indigo-400 bg-indigo-500/15 text-indigo-200 shadow-glow'
                : 'border-slate-300 dark:border-slate-700/75 text-slate-600 dark:text-slate-300 hover:border-slate-400'
            }`}
          >
            <Moon className="w-5 h-5 text-indigo-400 shrink-0" />
            <div>
              <div className="text-xs font-bold">Graphite Slate</div>
              <div className="text-[11px] opacity-75">Balanced charcoal-gray layered workspace</div>
            </div>
          </button>
        </div>
      </div>

      {/* Live System Health */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Server className="w-4 h-4 text-teal-600" />
          Live Backend &amp; Persistence Status
        </h2>
        {health ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="surface-muted p-4 space-y-1">
              <div className="text-slate-500">API Status</div>
              <div className="font-bold text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span className="capitalize">{health.status} (v{health.version})</span>
              </div>
            </div>
            <div className="surface-muted p-4 space-y-1">
              <div className="text-slate-500">ML Inference Pipeline</div>
              <div className="font-bold text-slate-900 dark:text-white">
                {health.ml_model_loaded ? 'Loaded & Ready' : 'Not Loaded'}
              </div>
            </div>
            <div className="surface-muted p-4 space-y-1">
              <div className="text-slate-500 flex items-center gap-1">
                <Database className="w-3.5 h-3.5" /> Persistence Mode
              </div>
              <div className="font-bold text-slate-900 dark:text-white">{health.database_mode}</div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Checking backend health...</p>
        )}
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {capabilities?.disclaimer}
        </p>
      </div>
    </div>
  );
}
