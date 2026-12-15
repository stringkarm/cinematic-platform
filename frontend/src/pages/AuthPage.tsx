import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, Shield, User as UserIcon } from 'lucide-react';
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
      navigate(res.user.role === 'admin' ? '/admin' : '/');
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
      navigate(res.user.role === 'admin' ? '/admin' : '/');
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#11131A] p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E50914] text-white shadow-lg shadow-[#E50914]/30">
            <Film className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            {mode === 'login' ? 'Sign In to CINEMATIC' : 'Create Your Account'}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Access your 3D seat bookings, QR tickets, and cinema perks
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#181B24] px-4 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Contact Number</label>
                <input
                  type="text"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="+63 917 000 0000"
                  className="w-full rounded-xl border border-white/10 bg-[#181B24] px-4 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#181B24] px-4 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#181B24] px-4 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#E50914] py-3 text-sm font-semibold text-white shadow-lg shadow-[#E50914]/25 hover:bg-[#FF4048] disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Demo Quick Login */}
        <div className="mt-6 border-t border-white/10 pt-5">
          <p className="mb-3 text-center text-[11px] uppercase tracking-wider text-zinc-500">
            Instant Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => quickLogin('customer@cinematic.ph', 'Customer123!')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#181B24] py-2.5 text-xs font-semibold text-zinc-200 hover:border-white/25 cursor-pointer"
            >
              <UserIcon className="h-3.5 w-3.5 text-sky-400" />
              Customer Demo
            </button>
            <button
              type="button"
              onClick={() => quickLogin('admin@cinematic.ph', 'Admin123!')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D6A84F]/30 bg-[#D6A84F]/10 py-2.5 text-xs font-semibold text-[#D6A84F] hover:bg-[#D6A84F]/20 cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5" />
              Staff Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-zinc-400">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="font-semibold text-[#FF4048] hover:underline cursor-pointer"
          >
            {mode === 'login' ? 'Register' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  );
};
