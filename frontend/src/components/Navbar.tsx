import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
    <header className="no-print sticky top-0 z-50 border-b border-white/10 bg-[#08090D]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#E50914] to-[#99060D] shadow-lg shadow-[#E50914]/25 transition-transform group-hover:scale-105">
            <Film className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-wider text-white">
              CINE<span className="text-[#E50914]">MATIC</span>
            </span>
            <p className="text-[10px] uppercase tracking-[0.22em] text-zinc-400">3D Luxury Cinema</p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          <Link
            to="/"
            className={`text-sm font-medium transition-colors hover:text-white ${
              location.pathname === '/' ? 'text-white' : 'text-zinc-400'
            }`}
          >
            Home
          </Link>
          <button
            onClick={() => scrollToSection('now-showing')}
            className="text-sm font-medium text-zinc-400 transition-colors hover:text-white cursor-pointer"
          >
            Now Showing
          </button>
          <button
            onClick={() => scrollToSection('coming-soon')}
            className="text-sm font-medium text-zinc-400 transition-colors hover:text-white cursor-pointer"
          >
            Coming Soon
          </button>
          <button
            onClick={() => scrollToSection('cinemas')}
            className="text-sm font-medium text-zinc-400 transition-colors hover:text-white cursor-pointer"
          >
            Cinemas
          </button>
          <Link
            to="/my-reservations"
            className={`flex items-center gap-1.5 text-sm font-medium transition-colors hover:text-white ${
              location.pathname === '/my-reservations' ? 'text-white' : 'text-zinc-400'
            }`}
          >
            <Ticket className="h-4 w-4 text-[#E50914]" />
            My Reservations
          </Link>
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className={`flex items-center gap-1.5 text-sm font-medium transition-colors hover:text-[#D6A84F] ${
                location.pathname === '/admin' ? 'text-[#D6A84F]' : 'text-zinc-400'
              }`}
            >
              <Shield className="h-4 w-4" />
              Admin
            </Link>
          )}
        </nav>

        {/* Auth / Profile */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-[#181B24] px-3.5 py-1.5">
                <UserIcon className="h-4 w-4 text-[#E50914]" />
                <span className="text-sm font-medium text-white">{user.fullName.split(' ')[0]}</span>
                {user.role === 'admin' && (
                  <span className="rounded bg-[#D6A84F]/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#D6A84F]">
                    Staff
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Sign Out"
                className="rounded-full border border-white/10 p-2 text-zinc-400 transition hover:border-white/20 hover:text-white cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="rounded-full bg-[#E50914] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-[#E50914]/25 transition hover:bg-[#FF4048]"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-white/10 p-2 text-zinc-300 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#11131A] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link to="/" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-white">
              Home
            </Link>
            <button onClick={() => scrollToSection('now-showing')} className="text-left text-sm text-zinc-300">
              Now Showing
            </button>
            <button onClick={() => scrollToSection('coming-soon')} className="text-left text-sm text-zinc-300">
              Coming Soon
            </button>
            <button onClick={() => scrollToSection('cinemas')} className="text-left text-sm text-zinc-300">
              Cinemas
            </button>
            <Link to="/my-reservations" onClick={() => setMobileOpen(false)} className="text-sm text-zinc-300">
              My Reservations
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin" onClick={() => setMobileOpen(false)} className="text-sm text-[#D6A84F]">
                Admin Dashboard
              </Link>
            )}
            <div className="pt-2 border-t border-white/10">
              {user ? (
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="text-sm font-medium text-[#FF4048]"
                >
                  Sign Out ({user.fullName})
                </button>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="inline-block rounded-lg bg-[#E50914] px-4 py-2 text-sm font-semibold text-white"
                >
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
