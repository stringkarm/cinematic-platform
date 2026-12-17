import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Film, Code2, Sparkles, Heart } from 'lucide-react';
import { Reveal } from './MotionFX';

const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.0.0';

const FOOTER_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/my-reservations', label: 'My Reservations' },
  { to: '/auth', label: 'Sign In' },
];

export const Footer: React.FC = () => {
  return (
    <footer className="no-print mx-auto w-full max-w-7xl px-4 pb-8 pt-10 sm:px-6 lg:px-8">
      <Reveal>
        <div className="glass-panel overflow-hidden rounded-[2.25rem] px-6 py-8 sm:px-10">
          {/* Decorative glow */}
          <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[70%] -translate-x-1/2 rounded-full bg-[#E50914]/20 blur-3xl" />

          <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-3 group">
              <motion.div
                whileHover={{ rotate: -10, scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E50914] to-[#99060D] shadow-lg shadow-[#E50914]/40 ring-1 ring-white/20"
              >
                <Film className="h-5 w-5 text-white" />
              </motion.div>
              <div>
                <span className="font-display text-lg font-bold tracking-wider text-white">
                  CINE<span className="text-[#E50914]">MATIC</span>
                </span>
                <p className="text-xs text-zinc-400">3D Interactive Cinema Seat Reservation Platform</p>
              </div>
            </Link>

            {/* Quick Links */}
            <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {FOOTER_LINKS.map((link) => (
                <motion.div key={link.to} whileHover={{ y: -2 }} whileTap={{ scale: 0.94 }}>
                  <Link
                    to={link.to}
                    className="glass-pill inline-block rounded-full px-4 py-2 text-zinc-300 hover:text-white"
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
          </div>

          {/* Bottom credit row: Developed by → All rights reserved → Version */}
          <div className="relative z-10 mt-7 flex flex-col items-center gap-3 border-t border-white/10 pt-6 text-xs text-zinc-400 sm:flex-row sm:justify-center sm:gap-2.5">
            <motion.span
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-semibold text-zinc-200 cursor-default"
            >
              <Code2 className="h-3.5 w-3.5 text-[#E50914]" />
              Developed by: <span className="text-white">Kareum</span>
            </motion.span>

            <span className="hidden text-zinc-600 sm:inline">•</span>

            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              &copy; {new Date().getFullYear()} <span className="font-semibold text-white">CINEMATIC</span>. All rights
              reserved.
              <Heart className="h-3 w-3 fill-[#E50914] text-[#E50914]" />
            </span>

            <span className="hidden text-zinc-600 sm:inline">•</span>

            <motion.span
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-semibold text-[#D6A84F] cursor-default"
            >
              <Sparkles className="h-3 w-3" />
              Version {APP_VERSION}
            </motion.span>
          </div>
        </div>
      </Reveal>
    </footer>
  );
};
