import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getErrorMessage } from '../services/api';
import AuroraButton from '../components/AuroraButton';
import BorderBeam from '../components/BorderBeam';
import createAccountArtwork from '../../Images/create_account.png';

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
    <div className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden grid grid-cols-1 lg:grid-cols-2 app-canvas-backdrop">
      {/* LEFT HALF: Full-bleed image covering the entire half section with softened opacity */}
      <div className="relative w-full h-72 sm:h-96 lg:h-[100dvh] bg-[#161a23] overflow-hidden">
        <img
          src={createAccountArtwork}
          alt="Question Intelligence System — AI Tutor illustrating Bloom's Taxonomy Remember through Create with Machine Learning, NLP, and Educational Analytics"
          width={876}
          height={887}
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-cover object-center block select-none opacity-85 transition-opacity duration-300"
        />
      </div>

      {/* RIGHT HALF: Zero-scroll stacked Create Account form on desktop */}
      <div className="flex flex-col justify-between p-3.5 sm:p-4 lg:px-8 lg:py-2.5 lg:h-[100dvh] lg:overflow-hidden">
        {/* Top Navigation & Theme Controls */}
        <div className="w-full max-w-md mx-auto flex items-center justify-between gap-3 shrink-0">
          <AuroraButton to="/" variant="secondary" size="xs" hueOffset={3}>
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </AuroraButton>

          <AuroraButton
            type="button"
            variant="secondary"
            size="xs"
            hueOffset={6}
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

        {/* Form Card — compact vertical margins/padding so stacked inputs fit cleanly in 100dvh */}
        <div className="w-full max-w-md mx-auto my-1 shrink-0">
          <div className="surface-card relative overflow-hidden px-5 py-3.5 sm:px-6 sm:py-4 space-y-2.5 border-slate-200/90 dark:border-indigo-500/25 shadow-xl">
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-500/30 text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Get Started Free
              </div>

              <h1
                className="font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight"
                style={{ fontSize: 'clamp(1.25rem, 1.05rem + 0.75vw, 1.6rem)' }}
              >
                Create your account
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Start analysing question papers, engineering courses, and cognitive balance.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-2">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 text-xs font-medium border border-rose-200 dark:border-rose-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Compact Visual Role Selector */}
              <div>
                <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Account Role <span className="text-rose-500" aria-hidden="true">*</span>
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('teacher')}
                    aria-pressed={role === 'teacher'}
                    className={`px-2.5 py-1.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
                      role === 'teacher'
                        ? 'border-brand-500 bg-brand-50/80 dark:bg-indigo-500/20 dark:border-indigo-400 shadow-sm ring-2 ring-brand-500/20'
                        : 'border-slate-200 dark:border-slate-600/80 bg-white dark:bg-[#2c3342] opacity-85 hover:opacity-100'
                    }`}
                  >
                    <GraduationCap
                      className={`w-4 h-4 shrink-0 ${
                        role === 'teacher' ? 'text-brand-600 dark:text-indigo-300' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                        Teacher / Faculty
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Paper Studio &amp; Review
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    aria-pressed={role === 'student'}
                    className={`px-2.5 py-1.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
                      role === 'student'
                        ? 'border-teal-500 bg-teal-50/80 dark:bg-teal-500/20 dark:border-teal-400 shadow-sm ring-2 ring-teal-500/20'
                        : 'border-slate-200 dark:border-slate-600/80 bg-white dark:bg-[#2c3342] opacity-85 hover:opacity-100'
                    }`}
                  >
                    <BookOpen
                      className={`w-4 h-4 shrink-0 ${
                        role === 'student' ? 'text-teal-600 dark:text-teal-300' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                        Student / Learner
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Analyzers, Bank &amp; Lab
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Single-column stacked inputs */}
              <div>
                <label
                  htmlFor="signup-name"
                  className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-0.5"
                >
                  Full Name <span className="text-rose-500" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Prof. Swaroop Sharma"
                    className="input-field py-1.5 pl-9 text-sm"
                    minLength={2}
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-email"
                  className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-0.5"
                >
                  Email address <span className="text-rose-500" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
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
                    className="input-field py-1.5 pl-9 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-password"
                  className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-0.5"
                >
                  Password <span className="text-rose-500" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="input-field py-1.5 pl-9 pr-9 text-sm"
                    minLength={6}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-confirm"
                  className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-0.5"
                >
                  Confirm Password <span className="text-rose-500" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-confirm"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="input-field py-1.5 pl-9 text-sm"
                    required
                  />
                </div>
              </div>

              {password && (
                <div className="flex items-center gap-2">
                  <div className="grid grid-cols-4 gap-1 h-1 flex-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`rounded-full transition-colors ${
                          strength.score >= step ? strength.color : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                    {strength.label}
                  </span>
                </div>
              )}

              <AuroraButton type="submit" disabled={loading} size="sm" hueOffset={5} className="w-full min-h-[42px]">
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                {loading ? 'Creating account...' : 'Create Free Account'}
              </AuroraButton>
            </form>

            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Already have an account?{' '}
                <Link to="/login" className="font-bold text-brand-600 dark:text-indigo-400 hover:underline">
                  Sign in
                </Link>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Bloom AI &amp; Domains
              </span>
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
    </div>
  );
}
