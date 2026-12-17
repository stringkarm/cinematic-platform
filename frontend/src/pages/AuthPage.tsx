import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Film, Shield, User as UserIcon, UserCog } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useReservationStore } from '../store/useReservationStore';
import { User } from '../types';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth, addToast } = useReservationStore();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { fullName, email, password, contactNumber };

      const res = await apiFetch<{ token: string; user: User }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuth(res.user, res.token);
      addToast('success', `Welcome back, ${res.user.fullName}!`);
      navigate(res.user.role === 'admin' || res.user.role === 'staff' ? '/admin' : '/');
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: demoPassword }),
      });
      setAuth(res.user, res.token);
      addToast('success', `Signed in as ${res.user.fullName}`);
      navigate(res.user.role === 'admin' || res.user.role === 'staff' ? '/admin' : '/');
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="glass-panel w-full max-w-md rounded-[2.25rem] p-8"
      >
        <div className="relative z-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E50914] to-[#99060D] text-white shadow-xl shadow-[#E50914]/40 ring-1 ring-white/20">
            <Film className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            {mode === 'login' ? 'Sign In to CINEMATIC' : 'Create Your Account'}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Access your 3D seat bookings, QR tickets, and cinema perks
          </p>

          {/* Interactive sliding pill switcher */}
          <div className="glass-pill mx-auto mt-5 inline-grid grid-cols-2 rounded-full p-1">
            {(['login', 'register'] as const).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`relative rounded-full px-5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    active ? 'text-white' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] shadow-md shadow-[#E50914]/35"
                    />
                  )}
                  <span className="relative z-10">{m === 'login' ? 'Sign In' : 'Create Account'}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="relative z-10 mt-6 space-y-4">
          <AnimatePresence initial={false}>
            {mode === 'register' && (
              <motion.div
                key="register-fields"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-4 overflow-hidden"
              >
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="glass-input w-full rounded-2xl px-4 py-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Contact Number</label>
                  <input
                    type="text"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="+63 917 000 0000"
                    className="glass-input w-full rounded-2xl px-4 py-3 text-sm text-white"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="glass-input w-full rounded-2xl px-4 py-3 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="glass-input w-full rounded-2xl px-4 py-3 text-sm text-white"
            />
          </div>

          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            type="submit"
            disabled={loading}
            className="btn-glow w-full rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#E50914]/35 ring-1 ring-white/20 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </motion.button>
        </form>

        <div className="mt-6 border-t border-white/10 pt-5">
          <p className="mb-3 text-center text-[11px] uppercase tracking-wider text-zinc-400">
            Instant Demo Accounts
          </p>
          <div className="grid grid-cols-3 gap-2">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => quickLogin('customer@cinematic.ph', 'Customer123!')}
              className="glass-pill flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold text-zinc-200 hover:text-white cursor-pointer"
            >
              <UserIcon className="h-3.5 w-3.5 text-sky-400" />
              Customer
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => quickLogin('staff@cinematic.ph', 'Staff123!')}
              className="flex items-center justify-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/15 py-2.5 text-xs font-bold text-sky-300 hover:bg-sky-500/25 cursor-pointer"
            >
              <UserCog className="h-3.5 w-3.5" />
              Staff
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => quickLogin('admin@cinematic.ph', 'Admin123!')}
              className="flex items-center justify-center gap-1.5 rounded-full border border-[#D6A84F]/40 bg-[#D6A84F]/15 py-2.5 text-xs font-bold text-[#D6A84F] hover:bg-[#D6A84F]/25 cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </motion.button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-zinc-400">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="font-bold text-[#FF4048] hover:underline cursor-pointer"
          >
            {mode === 'login' ? 'Register' : 'Sign In'}
          </button>
        </p>
      </motion.div>
    </div>
  );
};
