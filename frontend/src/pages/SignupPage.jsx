import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Moon,
  Sparkles,
  Sun,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getErrorMessage } from '../services/api';

export default function SignupPage() {
  const { signup } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('teacher');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    const labels = ['Too short', 'Weak', 'Fair', 'Strong', 'Very strong'];
    const colors = ['bg-rose-500', 'bg-rose-500', 'bg-amber-500', 'bg-emerald-500', 'bg-teal-500'];
    return { score, label: labels[score], color: colors[score] };
  }, [password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await signup(name.trim(), email.trim(), password, role);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 app-canvas-backdrop bg-dot-grid relative overflow-hidden">
      <div className="w-full max-w-md flex items-center justify-between mb-4">
        <Link to="/" className="btn-ghost text-xs">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/80 dark:bg-[#111930] text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-brand-600" />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>

      <div className="surface-card w-full max-w-md p-6 sm:p-8 space-y-5 border-slate-200/90 dark:border-indigo-500/20">
        <div className="text-center space-y-2">
          <Link
            to="/"
            className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-600 via-indigo-600 to-teal-500 flex items-center justify-center text-white shadow-glow"
          >
            <Sparkles className="w-6 h-6" aria-hidden="true" />
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Create your account
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Start analysing question papers, engineering courses, and cognitive balance.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Visual Role Selector Cards */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Select Account Role *
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole('teacher')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  role === 'teacher'
                    ? 'border-brand-500 bg-brand-50/70 dark:bg-indigo-500/15 dark:border-indigo-400 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700/75 bg-white dark:bg-[#0d1529] opacity-80 hover:opacity-100'
                }`}
              >
                <GraduationCap
                  className={`w-4 h-4 mb-1 ${
                    role === 'teacher' ? 'text-brand-600 dark:text-indigo-300' : 'text-slate-400'
                  }`}
                />
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Teacher / Faculty
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Includes Paper Studio &amp; Review
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole('student')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  role === 'student'
                    ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-500/15 dark:border-teal-400 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700/75 bg-white dark:bg-[#0d1529] opacity-80 hover:opacity-100'
                }`}
              >
                <BookOpen
                  className={`w-4 h-4 mb-1 ${
                    role === 'student' ? 'text-teal-600 dark:text-teal-300' : 'text-slate-400'
                  }`}
                />
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Student / Learner
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Analyzers, Bank &amp; Lab
                </div>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="signup-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name *
            </label>
            <input
              id="signup-name"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Prof. Swaroop Sharma"
              className="input-field"
              minLength={2}
              required
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Email address *
            </label>
            <input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="educator@university.edu"
              className="input-field"
              required
            />
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Password * (min. 6 characters)
            </label>
            <div className="relative">
              <input
                id="signup-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Choose a strong password"
                className="input-field pr-11"
                minLength={6}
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

            {password && (
              <div className="mt-2 space-y-1">
                <div className="grid grid-cols-4 gap-1 h-1.5">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`rounded-full transition-colors ${
                        strength.score >= step ? strength.color : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Password strength: <span className="font-semibold text-slate-700 dark:text-slate-200">{strength.label}</span>
                </p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="signup-confirm" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Confirm Password *
            </label>
            <input
              id="signup-confirm"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="input-field"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-200/80 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 dark:text-indigo-400 hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
