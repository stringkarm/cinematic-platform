import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useMotionValueEvent, useScroll } from 'framer-motion';
import { Film, Ticket, Shield, User as UserIcon, LogOut, Menu, X } from 'lucide-react';
import { useReservationStore } from '../store/useReservationStore';

type NavItem =
  | { kind: 'route'; key: string; label: string; to: string; icon?: React.ReactNode; gold?: boolean }
  | { kind: 'section'; key: string; label: string; section: string };

const SECTIONS = ['now-showing', 'coming-soon', 'cinemas'];

export const Navbar: React.FC = () => {
  const { user, logout } = useReservationStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 24));

  // Highlight the home section currently in view
  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection(null);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActiveSection(visible[0].target.id);
        else if (window.scrollY < 300) setActiveSection(null);
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.25, 0.5] }
    );
    const timer = window.setTimeout(() => {
      SECTIONS.forEach((id) => {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      });
    }, 300);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [location.pathname]);

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 650);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const items: NavItem[] = [
    { kind: 'route', key: 'home', label: 'Home', to: '/' },
    { kind: 'section', key: 'now-showing', label: 'Now Showing', section: 'now-showing' },
    { kind: 'section', key: 'coming-soon', label: 'Coming Soon', section: 'coming-soon' },
    { kind: 'section', key: 'cinemas', label: 'Cinemas', section: 'cinemas' },
    {
      kind: 'route',
      key: 'my-reservations',
      label: 'My Reservations',
      to: '/my-reservations',
      icon: <Ticket className="h-3.5 w-3.5" />,
    },
    ...(user?.role === 'admin' || user?.role === 'staff'
      ? [
          {
            kind: 'route' as const,
            key: 'admin',
            label: user.role === 'admin' ? 'Admin' : 'Staff',
            to: '/admin',
            icon: <Shield className="h-3.5 w-3.5" />,
            gold: true,
          },
        ]
      : []),
  ];

  const isActive = (item: NavItem) => {
    if (item.kind === 'section') return location.pathname === '/' && activeSection === item.section;
    if (item.to === '/') return location.pathname === '/' && !activeSection;
    return location.pathname === item.to;
  };

  return (
    <header className="no-print sticky top-3 z-50 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
        className={`glass-panel flex items-center justify-between rounded-full transition-all duration-500 ${
          scrolled ? 'px-4 py-2 !bg-[#0b0c12]/60 shadow-2xl' : 'px-5 py-2.5'
        }`}
      >
        {/* Logo */}
        <Link to="/" className="relative z-10 flex items-center gap-2.5 group">
          <motion.div
            whileHover={{ rotate: 10, scale: 1.08 }}
            whileTap={{ scale: 0.88, rotate: -10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            className={`flex items-center justify-center rounded-full bg-gradient-to-br from-[#E50914] to-[#99060D] shadow-lg shadow-[#E50914]/40 ring-1 ring-white/20 transition-all duration-500 ${
              scrolled ? 'h-9 w-9' : 'h-10 w-10'
            }`}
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

        {/* Desktop Nav with sliding liquid-glass indicator */}
        <nav className="relative z-10 hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 md:flex">
          {items.map((item) => {
            const active = isActive(item);
            const gold = item.kind === 'route' && item.gold;
            const content = (
              <>
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={`absolute inset-0 rounded-full ${
                      gold
                        ? 'bg-[#D6A84F] shadow-md shadow-[#D6A84F]/30'
                        : 'bg-gradient-to-r from-[#E50914] to-[#FF4048] shadow-lg shadow-[#E50914]/40'
                    }`}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {item.kind === 'route' && item.icon}
                  {item.label}
                </span>
              </>
            );
            const cls = `relative rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
              active ? (gold ? 'text-black' : 'text-white') : gold ? 'text-[#D6A84F] hover:bg-[#D6A84F]/15' : 'text-zinc-300 hover:bg-white/10 hover:text-white'
            }`;
            return item.kind === 'route' ? (
              <Link
                key={item.key}
                to={item.to}
                onClick={() => item.to === '/' && window.scrollTo({ top: 0, behavior: 'smooth' })}
                className={cls}
              >
                {content}
              </Link>
            ) : (
              <button key={item.key} onClick={() => scrollToSection(item.section)} className={cls}>
                {content}
              </button>
            );
          })}
        </nav>

        {/* Auth / Profile */}
        <div className="relative z-10 hidden items-center gap-2.5 md:flex">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="glass-pill flex items-center gap-2 rounded-full px-3.5 py-1.5">
                <UserIcon className="h-3.5 w-3.5 text-[#E50914]" />
                <span className="text-xs font-semibold text-white">{user.fullName.split(' ')[0]}</span>
                {(user.role === 'admin' || user.role === 'staff') && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      user.role === 'admin' ? 'bg-[#D6A84F]/20 text-[#D6A84F]' : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {user.role === 'admin' ? 'Admin' : 'Staff'}
                  </span>
                )}
              </div>
              <motion.button
                whileHover={{ scale: 1.1, rotate: -8 }}
                whileTap={{ scale: 0.85 }}
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Sign Out"
                className="glass-pill rounded-full p-2 text-zinc-300 hover:text-white cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </motion.button>
            </div>
          ) : (
            <Link to="/auth">
              <motion.span
                whileHover={{ scale: 1.05, y: -1 }}
                whileTap={{ scale: 0.92 }}
                className="btn-glow inline-block rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] px-5 py-2 text-xs font-bold text-white shadow-lg shadow-[#E50914]/40 ring-1 ring-white/20"
              >
                Sign In
              </motion.span>
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <motion.button
          whileTap={{ scale: 0.85, rotate: 90 }}
          onClick={() => setMobileOpen(!mobileOpen)}
          className="glass-pill relative z-10 rounded-full p-2 text-zinc-200 md:hidden cursor-pointer"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={mobileOpen ? 'x' : 'menu'}
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="block"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </motion.div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="glass-panel mt-2 origin-top rounded-[2rem] p-5 md:hidden"
          >
            <motion.div
              className="relative z-10 flex flex-col gap-1.5"
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.04 } } }}
            >
              {items.map((item) => (
                <motion.div
                  key={item.key}
                  variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0 } }}
                >
                  {item.kind === 'route' ? (
                    <Link
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`block rounded-2xl px-4 py-2.5 text-sm font-medium hover:bg-white/10 ${
                        isActive(item) ? 'bg-white/10 text-white' : item.gold ? 'text-[#D6A84F]' : 'text-zinc-300'
                      }`}
                    >
                      {item.key === 'admin'
                        ? user?.role === 'admin'
                          ? 'Admin Dashboard'
                          : 'Staff Workspace'
                        : item.label}
                    </Link>
                  ) : (
                    <button
                      onClick={() => scrollToSection(item.section)}
                      className={`w-full rounded-2xl px-4 py-2.5 text-left text-sm hover:bg-white/10 ${
                        isActive(item) ? 'bg-white/10 text-white' : 'text-zinc-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  )}
                </motion.div>
              ))}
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
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
