import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getErrorMessage } from '../services/api';
import AuroraButton from '../components/AuroraButton';
import BorderBeam from '../components/BorderBeam';
import loginArtwork from '../../Images/login_account.png';

export default function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden grid grid-cols-1 lg:grid-cols-2 app-canvas-backdrop">
      {/* LEFT HALF: Sign In Form */}
      <div className="flex flex-col justify-between p-4 sm:p-6 lg:px-10 lg:py-6 lg:h-[100dvh] overflow-y-auto">
        {/* Top Navigation & Theme Controls */}
        <div className="w-full max-w-md mx-auto flex items-center justify-between gap-3 shrink-0">
          <AuroraButton to="/" variant="secondary" size="sm" hueOffset={1}>
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </AuroraButton>

          <AuroraButton
            type="button"
            variant="secondary"
            size="sm"
            hueOffset={4}
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-brand-600" />
            )}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </AuroraButton>
        </div>

        {/* Form Card */}
        <div className="w-full max-w-md mx-auto my-4 shrink-0">
          <div className="surface-card relative overflow-hidden p-6 sm:p-7 space-y-5 border-slate-200/90 dark:border-indigo-500/25 shadow-xl">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-500/30 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                QIS Studio Workspace
              </div>

              <h1
                className="font-extrabold text-slate-900 dark:text-white tracking-tight"
                style={{ fontSize: 'clamp(1.45rem, 1.15rem + 1.1vw, 1.9rem)' }}
              >
                Welcome back
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Sign in to access Smart Paper Studio, question banks, and Cognitive Intelligence Lab.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 text-xs font-medium border border-rose-200 dark:border-rose-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Email address <span className="text-rose-500" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="educator@university.edu"
                    className="input-field pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Password <span className="text-rose-500" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pl-10 pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <AuroraButton type="submit" disabled={loading} size="md" hueOffset={3} className="w-full">
                <LogIn className="w-4 h-4" aria-hidden="true" />
                {loading ? 'Signing in...' : 'Sign In to Studio'}
              </AuroraButton>
            </form>

            <div className="pt-3.5 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2.5">
              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                New to Question Intelligence System?{' '}
                <Link to="/signup" className="font-bold text-brand-600 dark:text-indigo-400 hover:underline">
                  Create an account
                </Link>
              </p>

              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  7-day persistent session
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" />
                  Teacher &amp; Student portals
                </span>
              </div>
            </div>

            <BorderBeam
              size={140}
              duration={7}
              borderWidth={2}
              colorFrom="#38bdf8"
              colorTo="#818cf8"
            />
            <BorderBeam
              size={120}
              duration={7}
              delay={3.5}
              borderWidth={2}
              colorFrom="#a855f7"
              colorTo="#38bdf8"
            />
          </div>
        </div>

        {/* Footer note */}
        <p className="w-full max-w-md mx-auto text-center text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
          Question Intelligence System · Engineering Assessment Analytics
        </p>
      </div>

      {/* RIGHT HALF: Full-bleed image covering the entire half section with softened opacity */}
      <div className="relative w-full h-80 sm:h-96 lg:h-[100dvh] bg-[#161a23] overflow-hidden">
        <img
          src={loginArtwork}
          alt="Question Intelligence System — Analyse, Understand, Improve across Question Analysis, Analytics, Smart Insights, Better Assessments, and Improved Learning"
          width={876}
          height={887}
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-cover object-center block select-none opacity-85 transition-opacity duration-300"
        />
      </div>
    </div>
  );
}
