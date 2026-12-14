import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Headphones,
  Moon,
  Shield,
  Sun,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getApiError } from '../api/client.js';

const DEMO_ACCOUNTS = [
  {
    label: 'Employee',
    email: 'employee@resolvex.com',
    password: 'password123',
    desc: 'Create & track support tickets',
    icon: UserCheck,
    color: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50',
  },
  {
    label: 'Technician',
    email: 'tech@resolvex.com',
    password: 'password123',
    desc: 'Accept tickets, add resolution notes',
    icon: Wrench,
    color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/50',
  },
  {
    label: 'Admin',
    email: 'admin@resolvex.com',
    password: 'password123',
    desc: 'Assign techs, manage users & analytics',
    icon: Shield,
    color: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/50',
  },
];

export default function AuthPage() {
  const { login, register } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const user = await login({ email, password });
        showToast(`Welcome back, ${user.name}!`);
      } else {
        if (name.trim().length < 2) {
          setError('Please enter your full name (at least 2 characters).');
          setSubmitting(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setSubmitting(false);
          return;
        }
        const user = await register({ name, email, password, department });
        showToast(`Account created! Welcome, ${user.name}`);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (account) => {
    setError('');
    setMode('login');
    setEmail(account.email);
    setPassword(account.password);
    setSubmitting(true);
    try {
      const user = await login({ email: account.email, password: account.password });
      showToast(`Signed in as ${user.name} (${account.label})`);
      navigate('/dashboard');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      {/* Left Hero Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-12 text-white relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-24 -bottom-24 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md border border-white/20">
            <Headphones className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">ResolveX</h1>
            <p className="text-xs text-indigo-200">Enterprise IT Support Ticket Platform</p>
          </div>
        </div>

        <div className="relative space-y-6 max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium text-indigo-100 border border-white/15">
            Centralized IT Service Desk
          </span>
          <h2 className="text-4xl font-bold leading-tight tracking-tight">
            Turn scattered IT requests into fast, trackable resolutions.
          </h2>
          <p className="text-indigo-100/90 text-base leading-relaxed">
            Employees report technical issues in seconds, admins route urgent tickets to the right
            specialists, and IT technicians resolve problems with full audit visibility.
          </p>

          <div className="grid gap-3 pt-2">
            {[
              'Role-based dashboards for Employees, Technicians & Admins',
              'Real-time priority triage, file attachments & ticket comments',
              'Resolution time analytics, SLA insights & email notifications',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 text-sm text-indigo-50">
                <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-indigo-200/80">
          ResolveX MERN Platform • MongoDB • Express • React • Node.js
        </p>
      </div>

      {/* Right Auth Panel */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16 relative">
        <button
          onClick={toggleTheme}
          className="absolute top-6 right-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          title="Toggle light/dark mode"
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5 mb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Headphones className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-white">ResolveX</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {mode === 'login' ? 'Sign in to ResolveX' : 'Create an Employee account'}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {mode === 'login'
                ? 'Access your IT support dashboard and active tickets.'
                : 'Register to submit and track IT support requests.'}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-slate-200/70 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Patel"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Engineering, Finance, Design..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Employee Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* One-Click Demo Accounts */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">
              Quick Demo Sign-In (Password: password123)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.label}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoLogin(acc)}
                    className="flex flex-col items-start rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-left hover:border-indigo-400 dark:hover:border-indigo-600 transition cursor-pointer"
                  >
                    <div className={`rounded-lg p-1.5 mb-2 ${acc.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {acc.label}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                      {acc.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
