import React from 'react';
import { Link } from 'react-router-dom';
import { Film, Code2, Sparkles } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="no-print mx-auto w-full max-w-7xl px-4 pb-8 pt-6 sm:px-6 lg:px-8">
      <div className="glass-panel rounded-3xl px-6 py-7 sm:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#E50914] to-[#99060D] shadow-lg shadow-[#E50914]/30">
              <Film className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-wider text-white">
                CINE<span className="text-[#E50914]">MATIC</span>
              </span>
              <p className="text-xs text-zinc-400">3D Interactive Cinema Seat Reservation Platform</p>
            </div>
          </div>

          {/* Quick Links */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <Link
              to="/"
              className="glass-pill rounded-full px-4 py-1.5 text-zinc-300 transition hover:text-white"
            >
              Home
            </Link>
            <Link
              to="/my-reservations"
              className="glass-pill rounded-full px-4 py-1.5 text-zinc-300 transition hover:text-white"
            >
              My Reservations
            </Link>
            <Link
              to="/auth"
              className="glass-pill rounded-full px-4 py-1.5 text-zinc-300 transition hover:text-white"
            >
              Sign In
            </Link>
          </div>
        </div>

        {/* Bottom Metadata Row */}
        <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-5 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-semibold text-zinc-200">
              <Code2 className="h-3.5 w-3.5 text-[#E50914]" />
              Developer: <span className="text-white">Kareum</span>
            </span>
            <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-semibold text-[#D6A84F]">
              <Sparkles className="h-3 w-3" />
              Version 1.0.0
            </span>
          </div>

          <p className="text-zinc-400">
            &copy; {new Date().getFullYear()} <span className="font-semibold text-white">CINEMATIC</span>. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
