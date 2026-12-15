import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Film, Ticket, Shield, User as UserIcon, LogOut, Menu, X } from 'lucide-react';
import { useReservationStore } from '../store/useReservationStore';

export const Navbar: React.FC = () => {
  const { user, logout } = useReservationStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="no-print sticky top-3 z-50 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="glass-panel flex items-center justify-between rounded-full px-5 py-2.5">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <motion.div
            whileHover={{ rotate: 8, scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#E50914] to-[#99060D] shadow-lg shadow-[#E50914]/35"
          >
            <Film className="h-5 w-5 text-white" />
          </motion.div>
          <div>
            <span className="font-display text-lg font-bold tracking-wider text-white">
              CINE<span className="text-[#E50914]">MATIC</span>
            </span>
            <p className="text-[9px] uppercase tracking-[0.24em] text-zinc-400">3D Luxury Cinema</p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1.5 rounded-full bg-white/[0.04] p-1 border border-white/10 md:flex">
          <Link
            to="/"
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              location.pathname === '/'
                ? 'bg-[#E50914] text-white shadow-md shadow-[#E50914]/30'
                : 'text-zinc-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            Home
          </Link>
          <button
            onClick={() => scrollToSection('now-showing')}
            className="rounded-full px-4 py-1.5 text-xs font-semibold text-zinc-300 transition-all hover:bg-white/10 hover:text-white cursor-pointer"
          >
            Now Showing
          </button>
          <button
            onClick={() => scrollToSection('coming-soon')}
            className="rounded-full px-4 py-1.5 text-xs font-semibold text-zinc-300 transition-all hover:bg-white/10 hover:text-white cursor-pointer"
          >
            Coming Soon
          </button>
          <button
            onClick={() => scrollToSection('cinemas')}
            className="rounded-full px-4 py-1.5 text-xs font-semibold text-zinc-300 transition-all hover:bg-white/10 hover:text-white cursor-pointer"
          >
            Cinemas
          </button>
          <Link
            to="/my-reservations"
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              location.pathname === '/my-reservations'
                ? 'bg-[#E50914] text-white shadow-md shadow-[#E50914]/30'
                : 'text-zinc-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Ticket className="h-3.5 w-3.5 text-[#FF4048]" />
            My Reservations
          </Link>
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                location.pathname === '/admin'
                  ? 'bg-[#D6A84F] text-black'
                  : 'text-[#D6A84F] hover:bg-[#D6A84F]/15'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}
        </nav>

        {/* Auth / Profile */}
        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="glass-pill flex items-center gap-2 rounded-full px-3.5 py-1.5">
                <UserIcon className="h-3.5 w-3.5 text-[#E50914]" />
                <span className="text-xs font-semibold text-white">{user.fullName.split(' ')[0]}</span>
                {user.role === 'admin' && (
                  <span className="rounded-full bg-[#D6A84F]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#D6A84F]">
                    Staff
                  </span>
                )}
              </div>
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Sign Out"
                className="glass-pill rounded-full p-2 text-zinc-300 transition hover:text-white cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </motion.button>
            </div>
          ) : (
            <Link to="/auth">
              <motion.span
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="inline-block rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] px-5 py-2 text-xs font-bold text-white shadow-lg shadow-[#E50914]/30"
              >
                Sign In
              </motion.span>
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="glass-pill rounded-full p-2 text-zinc-200 md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            className="glass-panel mt-2 rounded-3xl p-5 md:hidden"
          >
            <div className="flex flex-col gap-2">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="rounded-full px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
              >
                Home
              </Link>
              <button
                onClick={() => scrollToSection('now-showing')}
                className="rounded-full px-4 py-2 text-left text-sm text-zinc-300 hover:bg-white/10"
              >
                Now Showing
              </button>
              <button
                onClick={() => scrollToSection('coming-soon')}
                className="rounded-full px-4 py-2 text-left text-sm text-zinc-300 hover:bg-white/10"
              >
                Coming Soon
              </button>
              <button
                onClick={() => scrollToSection('cinemas')}
                className="rounded-full px-4 py-2 text-left text-sm text-zinc-300 hover:bg-white/10"
              >
                Cinemas
              </button>
              <Link
                to="/my-reservations"
                onClick={() => setMobileOpen(false)}
                className="rounded-full px-4 py-2 text-sm text-zinc-300 hover:bg-white/10"
              >
                My Reservations
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full px-4 py-2 text-sm text-[#D6A84F] hover:bg-white/10"
                >
                  Admin Dashboard
                </Link>
              )}
              <div className="mt-2 border-t border-white/10 pt-3">
                {user ? (
                  <button
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="rounded-full bg-red-500/15 px-4 py-2 text-sm font-medium text-[#FF4048]"
                  >
                    Sign Out ({user.fullName})
                  </button>
                ) : (
                  <Link
                    to="/auth"
                    onClick={() => setMobileOpen(false)}
                    className="inline-block rounded-full bg-[#E50914] px-5 py-2 text-sm font-semibold text-white"
                  >
                    Sign In / Register
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
