import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Lock,
  LogIn,
  Mail,
  Moon,
  Sun,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getErrorMessage } from '../services/api';
import AuroraButton from '../components/AuroraButton';
import BrandLogo from '../components/BrandLogo';
import { K, ROWS, panelPath, restPath, rowOffsets } from '../utils/liquidEdge';
import '../styles/authMorph.css';

const WIDE_MQ = '(min-width: 821px) and (min-aspect-ratio: 1/1)';
const SWEEP_MS = 1550;
const SPREAD_RATIO = 0.2 / 1.55;
const LOGIN_REST_PATH = restPath(0);
const REG_REST_PATH = restPath(K);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Back-in-out curve matching GSAP back.inOut(1.1) for crisp liquid overshoot. */
function easeBackInOut(p, overshoot = 1.1) {
  const s = overshoot * 1.525;
  if (p < 0.5) {
    const t = p * 2;
    return 0.5 * (t * t * ((s + 1) * t - s));
  }
  const t = p * 2 - 2;
  return 0.5 * (t * t * ((s + 1) * t + s) + 2);
}

function FloatingField({
  label,
  name,
  type,
  value,
  autoComplete,
  icon: IconComp,
  error,
  shakeKey = 0,
  reveal = false,
  autoCapitalize,
  autoCorrect,
  spellCheck,
  placeholder = ' ',
  onChange,
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  const inputType = reveal && show ? 'text' : type;

  return (
    <div
      className={`qis-field qis-rise${error ? ' qis-field--err' : ''}${shakeKey > 0 && error ? ' qis-field--shake' : ''}`}
      key={shakeKey > 0 && error ? `${id}-shake-${shakeKey}` : id}
    >
      <div className="qis-field__box">
        <span className="qis-field__icon">
          <IconComp className="w-[18px] h-[18px]" aria-hidden="true" />
        </span>
        <input
          id={id}
          name={name}
          type={inputType}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          spellCheck={spellCheck}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
        <label htmlFor={id}>{label}</label>
        {reveal && (
          <button
            type="button"
            className="qis-field__show"
            aria-pressed={show}
            aria-label={show ? 'Hide password' : 'Show password'}
            onClick={() => setShow((prev) => !prev)}
          >
            {show ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      <p className="qis-field__err" id={`${id}-err`} role="alert">
        {error || ''}
      </p>
    </div>
  );
}

function ShadedCyanSphere({ kind, depth }) {
  return (
    <div className={`qis-sph qis-sph--${kind}`} aria-hidden="true">
      <div className="qis-depth" data-depth={depth}>
        <div className="qis-float">
          <div className="qis-ball">
            <div className="qis-ball__spin">
              <svg viewBox="0 0 100 100">
                <path d="M50 2 C26 26 26 74 50 98" />
                <path d="M50 2 C74 26 74 74 50 98" />
                <path d="M3 50 C30 40 70 40 97 50" />
              </svg>
            </div>
            <span className="qis-ball__shade" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPortalPage({ initialView }) {
  const { login, signup } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const routeIsSignup =
    initialView === 'register' || location.pathname === '/signup';

  const [isReg, setIsReg] = useState(routeIsSignup);
  const [swapping, setSwapping] = useState(false);

  // Login fields (same inputs & criteria as previous LoginPage)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Signup fields (same inputs, role selector & password strength as previous SignupPage)
  const [role, setRole] = useState('teacher');
  const [name, setName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [shakeCount, setShakeCount] = useState(0);
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const cardRef = useRef(null);
  const pathRef = useRef(null);
  const swapRafRef = useRef(null);
  const swapMidTimerRef = useRef(null);
  const isDark = theme === 'dark';

  const passwordStrength = useMemo(() => {
    let score = 0;
    if (regPassword.length >= 6) score += 1;
    if (regPassword.length >= 10) score += 1;
    if (/[A-Z]/.test(regPassword) && /[0-9]/.test(regPassword)) score += 1;
    if (/[^A-Za-z0-9]/.test(regPassword)) score += 1;
    const labels = ['Too short', 'Weak', 'Fair', 'Strong', 'Very strong'];
    const colors = [
      'bg-rose-500',
      'bg-rose-500',
      'bg-amber-500',
      'bg-cyan-500',
      'bg-teal-500',
    ];
    return { score, label: labels[score], color: colors[score] };
  }, [regPassword]);

  // Keep SVG resting path aligned initially and handle browser back/forward sync
  const runLiquidSwap = (targetReg, nextPath) => {
    if (swapping) return;
    setFieldErrors({});
    setServerError('');

    const pathEl = pathRef.current;
    const fromT = targetReg ? 0 : K;
    const toT = targetReg ? K : 0;

    if (nextPath && location.pathname !== nextPath) {
      navigate(nextPath, { replace: true });
    }

    if (
      !pathEl ||
      prefersReducedMotion() ||
      !window.matchMedia?.(WIDE_MQ).matches
    ) {
      pathEl?.setAttribute('d', targetReg ? REG_REST_PATH : LOGIN_REST_PATH);
      setIsReg(targetReg);
      return;
    }

    setSwapping(true);
    const offsets = rowOffsets().map((o) => o * SPREAD_RATIO);
    const runFrac = 1 - SPREAD_RATIO;
    const T = new Array(ROWS.length).fill(fromT);
    const F = new Array(ROWS.length).fill(0);
    const startTs = performance.now();

    swapMidTimerRef.current = window.setTimeout(() => {
      setIsReg(targetReg);
    }, SWEEP_MS * 0.5);

    const tick = (now) => {
      const elapsed = now - startTs;
      const clock = Math.min(1, elapsed / SWEEP_MS);

      for (let i = 0; i < ROWS.length; i += 1) {
        const p = Math.min(1, Math.max(0, (clock - offsets[i]) / runFrac));
        T[i] = fromT + (toT - fromT) * easeBackInOut(p, 1.1);
        F[i] = Math.sin(Math.PI * p);
      }

      pathEl.setAttribute('d', panelPath(T, F));

      if (clock < 1) {
        swapRafRef.current = requestAnimationFrame(tick);
      } else {
        pathEl.setAttribute('d', targetReg ? REG_REST_PATH : LOGIN_REST_PATH);
        swapRafRef.current = null;
        setSwapping(false);
      }
    };

    swapRafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const pathEl = pathRef.current;
    if (pathEl && !swapping) {
      pathEl.setAttribute('d', routeIsSignup ? REG_REST_PATH : LOGIN_REST_PATH);
    }
    if (!swapping && routeIsSignup !== isReg) {
      setIsReg(routeIsSignup);
      setFieldErrors({});
      setServerError('');
    }
  }, [routeIsSignup]);

  // Smooth pointer parallax on shaded spheres (no external dependency)
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const card = cardRef.current;
    if (!card) return undefined;

    const layers = Array.from(card.querySelectorAll('.qis-depth')).map((el) => ({
      el,
      k: Number(el.dataset.depth || 10),
      tx: 0,
      ty: 0,
      cx: 0,
      cy: 0,
    }));

    let rafId = null;

    const animateDepth = () => {
      let moving = false;
      for (const l of layers) {
        l.cx += (l.tx - l.cx) * 0.1;
        l.cy += (l.ty - l.cy) * 0.1;
        l.el.style.transform = `translate3d(${l.cx.toFixed(2)}px, ${l.cy.toFixed(2)}px, 0)`;
        if (Math.abs(l.tx - l.cx) > 0.05 || Math.abs(l.ty - l.cy) > 0.05) {
          moving = true;
        }
      }
      if (moving) {
        rafId = requestAnimationFrame(animateDepth);
      } else {
        rafId = null;
      }
    };

    const onPointerMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      for (const l of layers) {
        l.tx = nx * l.k;
        l.ty = ny * l.k;
      }
      if (rafId === null) {
        rafId = requestAnimationFrame(animateDepth);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (swapRafRef.current !== null) cancelAnimationFrame(swapRafRef.current);
      if (swapMidTimerRef.current) clearTimeout(swapMidTimerRef.current);
    };
  }, []);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErr = {};
    const emailClean = loginEmail.trim();

    if (!/^\S+@\S+\.\S+$/.test(emailClean)) {
      nextErr.loginEmail = emailClean ? 'Enter a valid email address' : 'Email address is required';
    }
    if (!loginPassword) {
      nextErr.loginPassword = 'Password is required';
    }

    if (Object.keys(nextErr).length > 0) {
      setFieldErrors(nextErr);
      setShakeCount((c) => c + 1);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      await login(emailClean, loginPassword);
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErr = {};
    const nameClean = name.trim();
    const emailClean = regEmail.trim();

    if (nameClean.length < 2) {
      nextErr.name = nameClean ? 'Minimum 2 characters' : 'Full name is required';
    }
    if (!/^\S+@\S+\.\S+$/.test(emailClean)) {
      nextErr.regEmail = emailClean ? 'Enter a valid email address' : 'Email address is required';
    }
    if (regPassword.length < 6) {
      nextErr.regPassword = regPassword
        ? 'Password must be at least 6 characters.'
        : 'Password is required';
    }
    if (confirmPassword !== regPassword) {
      nextErr.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErr).length > 0) {
      setFieldErrors(nextErr);
      setShakeCount((c) => c + 1);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      await signup(nameClean, emailClean, regPassword, role);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Could not create account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="qis-auth-stage">
      {/* Top Floating Controls: Back Home + Light/Dark Theme Switch */}
      <header className="w-full max-w-[1140px] flex items-center justify-between gap-3 shrink-0">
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
          aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
        >
          {isDark ? (
            <Sun className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-cyan-600" />
          )}
          <span>{isDark ? 'Light' : 'Dark'}</span>
        </AuroraButton>
      </header>

      {/* Main Split Liquid-Morph Auth Card */}
      <main
        ref={cardRef}
        className={`qis-auth-card my-auto${isReg ? ' is-reg' : ''}${swapping ? ' is-swapping' : ''}`}
      >
        <svg className="qis-panel" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="qis-cyan-panel" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={isDark ? '#0891b2' : '#06b6d4'} />
              <stop offset="55%" stopColor={isDark ? '#0e7490' : '#0891b2'} />
              <stop offset="100%" stopColor={isDark ? '#164e63' : '#0e7490'} />
            </linearGradient>
          </defs>
          <path
            ref={pathRef}
            d={isReg ? REG_REST_PATH : LOGIN_REST_PATH}
            fill="url(#qis-cyan-panel)"
          />
        </svg>

        {/* Left Welcome Copy (Login View) */}
        <section className={`qis-welcome qis-welcome--login${!isReg ? ' is-on' : ''}`} aria-hidden={isReg}>
          <p className="qis-welcome__brand">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-white/15 border border-white/25 text-white shrink-0">
              <BrandLogo className="w-5 h-5" />
            </span>
            <span>QIS Studio</span>
          </p>
          <h2>Welcome back</h2>
          <p className="qis-welcome__sub">Explainable Bloom &amp; Academic AI</p>
          <p className="qis-welcome__body">
            Access Smart Paper Studio, Cognitive Intelligence Lab, and your Question Bank in one workspace.
          </p>
        </section>

        {/* Right Welcome Copy (Create Account View) */}
        <section className={`qis-welcome qis-welcome--reg${isReg ? ' is-on' : ''}`} aria-hidden={!isReg}>
          <p className="qis-welcome__brand">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-white/15 border border-white/25 text-white shrink-0">
              <BrandLogo className="w-5 h-5" />
            </span>
            <span>QIS Studio</span>
          </p>
          <h2>Hello, educator</h2>
          <p className="qis-welcome__sub">Create your workspace</p>
          <p className="qis-welcome__body">
            Classify Revised Bloom levels, detect engineering branches &amp; syllabus topics, and design question papers effortlessly.
          </p>
        </section>

        {/* 3 Shaded Cyan Spheres around the liquid border */}
        <ShadedCyanSphere kind="corner" depth={8} />
        <ShadedCyanSphere kind="big" depth={18} />
        <ShadedCyanSphere kind="dot" depth={12} />

        {/* Form Column */}
        <section className="qis-auth-pane">
          <div className="qis-auth-inner" key={isReg ? 'register' : 'login'}>
            {!isReg ? (
              <form onSubmit={handleLoginSubmit} noValidate>
                <h1 className="qis-rise">Sign in</h1>
                <p className="qis-lede qis-rise">
                  Sign in to access Smart Paper Studio, question banks, and Cognitive Intelligence Lab.
                </p>

                {serverError && (
                  <div
                    role="alert"
                    className="qis-rise mb-3 flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 text-xs font-medium border border-rose-200 dark:border-rose-800"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{serverError}</span>
                  </div>
                )}

                <FloatingField
                  label="Email address"
                  name="email"
                  type="email"
                  value={loginEmail}
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  icon={Mail}
                  error={fieldErrors.loginEmail}
                  shakeKey={shakeCount}
                  onChange={(val) => {
                    setLoginEmail(val);
                    if (fieldErrors.loginEmail) setFieldErrors((p) => ({ ...p, loginEmail: '' }));
                  }}
                />

                <FloatingField
                  label="Password"
                  name="password"
                  type="password"
                  value={loginPassword}
                  autoComplete="current-password"
                  icon={Lock}
                  reveal
                  error={fieldErrors.loginPassword}
                  shakeKey={shakeCount}
                  onChange={(val) => {
                    setLoginPassword(val);
                    if (fieldErrors.loginPassword) setFieldErrors((p) => ({ ...p, loginPassword: '' }));
                  }}
                />

                <div className="qis-rise mt-1">
                  <AuroraButton type="submit" disabled={loading} size="md" hueOffset={3} className="w-full">
                    <LogIn className="w-4 h-4" aria-hidden="true" />
                    {loading ? 'Signing in...' : 'Sign In to Studio'}
                  </AuroraButton>
                </div>

                <p className="qis-alt qis-rise">
                  New to Question Intelligence System?{' '}
                  <button
                    type="button"
                    className="qis-link"
                    onClick={() => runLiquidSwap(true, '/signup')}
                  >
                    Create an account
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleSignupSubmit} noValidate>
                <h1 className="qis-rise">Create account</h1>
                <p className="qis-lede qis-rise">
                  Choose your role and create your free workspace account.
                </p>

                {serverError && (
                  <div
                    role="alert"
                    className="qis-rise mb-2.5 flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 text-xs font-medium border border-rose-200 dark:border-rose-800"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{serverError}</span>
                  </div>
                )}

                {/* Role Selector (Teacher / Student) */}
                <div className="qis-rise mb-2.5">
                  <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Account Role
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('teacher')}
                      aria-pressed={role === 'teacher'}
                      className={`px-2.5 py-1.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
                        role === 'teacher'
                          ? 'border-cyan-600 bg-cyan-50/90 dark:bg-cyan-500/20 dark:border-cyan-400 shadow-sm ring-2 ring-cyan-500/20'
                          : 'border-slate-200 dark:border-slate-600/80 bg-white/80 dark:bg-[#2b3343] opacity-85 hover:opacity-100'
                      }`}
                    >
                      <GraduationCap
                        className={`w-4 h-4 shrink-0 ${
                          role === 'teacher' ? 'text-cyan-700 dark:text-cyan-300' : 'text-slate-400'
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
                          ? 'border-cyan-600 bg-cyan-50/90 dark:bg-cyan-500/20 dark:border-cyan-400 shadow-sm ring-2 ring-cyan-500/20'
                          : 'border-slate-200 dark:border-slate-600/80 bg-white/80 dark:bg-[#2b3343] opacity-85 hover:opacity-100'
                      }`}
                    >
                      <BookOpen
                        className={`w-4 h-4 shrink-0 ${
                          role === 'student' ? 'text-cyan-700 dark:text-cyan-300' : 'text-slate-400'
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

                <FloatingField
                  label="Full Name"
                  name="name"
                  type="text"
                  value={name}
                  autoComplete="name"
                  icon={User}
                  error={fieldErrors.name}
                  shakeKey={shakeCount}
                  onChange={(val) => {
                    setName(val);
                    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
                  }}
                />

                <FloatingField
                  label="Email address"
                  name="email"
                  type="email"
                  value={regEmail}
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  icon={Mail}
                  error={fieldErrors.regEmail}
                  shakeKey={shakeCount}
                  onChange={(val) => {
                    setRegEmail(val);
                    if (fieldErrors.regEmail) setFieldErrors((p) => ({ ...p, regEmail: '' }));
                  }}
                />

                <FloatingField
                  label="Password (min 6 characters)"
                  name="password"
                  type="password"
                  value={regPassword}
                  autoComplete="new-password"
                  icon={Lock}
                  reveal
                  error={fieldErrors.regPassword}
                  shakeKey={shakeCount}
                  onChange={(val) => {
                    setRegPassword(val);
                    if (fieldErrors.regPassword) setFieldErrors((p) => ({ ...p, regPassword: '' }));
                  }}
                />

                <FloatingField
                  label="Confirm Password"
                  name="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  autoComplete="new-password"
                  icon={Lock}
                  error={fieldErrors.confirmPassword}
                  shakeKey={shakeCount}
                  onChange={(val) => {
                    setConfirmPassword(val);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                    }
                  }}
                />

                {regPassword && (
                  <div className="qis-rise flex items-center gap-2 mb-2">
                    <div className="grid grid-cols-4 gap-1 h-1 flex-1">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`rounded-full transition-colors ${
                            passwordStrength.score >= step
                              ? passwordStrength.color
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                      {passwordStrength.label}
                    </span>
                  </div>
                )}

                <div className="qis-rise mt-1">
                  <AuroraButton
                    type="submit"
                    disabled={loading}
                    size="sm"
                    hueOffset={5}
                    className="w-full min-h-[42px]"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    {loading ? 'Creating account...' : 'Create Free Account'}
                  </AuroraButton>
                </div>

                <p className="qis-alt qis-rise">
                  Already have an account?{' '}
                  <button
                    type="button"
                    className="qis-link"
                    onClick={() => runLiquidSwap(false, '/login')}
                  >
                    Sign in
                  </button>
                </p>
              </form>
            )}
          </div>
        </section>
      </main>

      <p className="text-center text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
        Question Intelligence System · Engineering Assessment Analytics
      </p>
      <Outlet />
    </div>
  );
}
