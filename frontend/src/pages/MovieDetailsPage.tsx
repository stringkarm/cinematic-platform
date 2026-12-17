import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Film,
  MapPin,
  Play,
  Star,
  Users,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { CinemaBranch, Movie, Showtime } from '../types';
import { TrailerModal } from '../components/TrailerModal';
import { useReservationStore } from '../store/useReservationStore';
import { Reveal } from '../components/MotionFX';

const ParallaxBackdrop: React.FC<{ backdropUrl: string; title: string; onBack: () => void }> = ({
  backdropUrl,
  title,
  onBack,
}) => {
  const headerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: headerRef,
    offset: ['start start', 'end start'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });
  const bgY = useTransform(smooth, [0, 1], ['0%', '25%']);
  const bgScale = useTransform(smooth, [0, 1], [1.05, 1.18]);

  return (
    <div ref={headerRef} className="relative -mt-16 h-[46vh] min-h-[340px] w-full overflow-hidden">
      <motion.img
        style={{ y: bgY, scale: bgScale }}
        src={backdropUrl}
        alt={title}
        className="h-full w-full object-cover will-change-transform"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07080c] via-[#07080c]/65 to-[#07080c]/30" />
      <div className="absolute inset-0 shadow-[inset_0_0_160px_rgba(7,8,12,0.85)]" />
      <div className="absolute top-24 left-4 sm:left-8 z-10">
        <motion.button
          whileHover={{ scale: 1.05, x: -2 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          onClick={onBack}
          className="glass-pill flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Movies
        </motion.button>
      </div>
    </div>
  );
};

function formatReadableDate(isoDate: string): { weekday: string; label: string } {
  const d = new Date(`${isoDate}T00:00:00`);
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
  const label = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  return { weekday, label };
}

export const MovieDetailsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedShowtime, setSelectedShowtime } = useReservationStore();

  const [trailerOpen, setTrailerOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedBranchId, setSelectedBranchId] = useState<number | 'all'>('all');

  const { data: movie, isLoading: loadingMovie } = useQuery<Movie>({
    queryKey: ['movie', id],
    queryFn: () => apiFetch(`/movies/${id}`),
  });

  const { data: showtimes = [], isLoading: loadingShowtimes } = useQuery<Showtime[]>({
    queryKey: ['showtimes', id],
    queryFn: () => apiFetch(`/showtimes?movieId=${id}`),
  });

  const { data: branches = [] } = useQuery<CinemaBranch[]>({
    queryKey: ['branches'],
    queryFn: () => apiFetch('/cinemas/branches'),
  });

  const availableDates = useMemo(() => {
    return Array.from(new Set(showtimes.map((s) => s.screening_date))).sort();
  }, [showtimes]);

  useEffect(() => {
    if (availableDates.length > 0 && !availableDates.includes(selectedDate)) {
      setSelectedDate(availableDates[0]);
    }
  }, [availableDates, selectedDate]);

  const filteredShowtimes = useMemo(() => {
    return showtimes.filter((s) => {
      if (selectedDate && s.screening_date !== selectedDate) return false;
      if (selectedBranchId !== 'all' && s.branch_id !== selectedBranchId) return false;
      return true;
    });
  }, [showtimes, selectedDate, selectedBranchId]);

  const groupedByBranch = useMemo(() => {
    const map = new Map<number, { branchName: string; branchCity: string; items: Showtime[] }>();
    for (const s of filteredShowtimes) {
      if (!map.has(s.branch_id)) {
        map.set(s.branch_id, { branchName: s.branch_name, branchCity: s.branch_city, items: [] });
      }
      map.get(s.branch_id)!.items.push(s);
    }
    return Array.from(map.entries());
  }, [filteredShowtimes]);

  if (loadingMovie || !movie) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <div className="glass-card h-96 animate-pulse rounded-[2rem]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Backdrop Header with Scroll Parallax */}
      <ParallaxBackdrop
        backdropUrl={movie.backdrop_url}
        title={movie.title}
        onBack={() => navigate('/')}
      />

      {/* Movie Info + Poster */}
      <div className="mx-auto -mt-36 max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <Reveal>
          <div className="glass-panel rounded-[2rem] p-6 sm:p-8 flex flex-col gap-8 lg:flex-row">
            <div className="group relative z-10 w-56 shrink-0 overflow-hidden rounded-[1.75rem] border border-white/20 bg-[#181B24] shadow-2xl mx-auto lg:mx-0">
              <img
                src={movie.poster_url}
                alt={movie.title}
                className="aspect-[2/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            </div>

            <div className="relative z-10 flex-1 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-[#E50914] px-3.5 py-1 text-white">{movie.age_rating}</span>
              <span className="glass-pill rounded-full px-3.5 py-1 text-zinc-200">{movie.genre}</span>
              <span className="glass-pill flex items-center gap-1 rounded-full px-3.5 py-1 text-[#D6A84F]">
                <Star className="h-3.5 w-3.5 fill-[#D6A84F]" />
                {movie.rating} / 10
              </span>
              <span className="glass-pill rounded-full px-3.5 py-1 text-emerald-300">
                From ₱{Number(movie.ticket_price ?? 250).toLocaleString()}
              </span>
            </div>

            <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl">
              {movie.title}
            </h1>

            <div className="mt-4 flex flex-wrap gap-5 text-sm text-zinc-300">
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#E50914]" />
                {movie.duration_minutes} minutes
              </span>
              <span className="flex items-center gap-2">
                <Film className="h-4 w-4 text-[#E50914]" />
                Director: <strong className="text-white">{movie.director}</strong>
              </span>
            </div>

            <p className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-300">{movie.synopsis}</p>

            <div className="mt-4 flex items-start gap-2 text-sm text-zinc-400">
              <Users className="h-4 w-4 shrink-0 text-[#E50914] mt-0.5" />
              <span>
                <strong className="text-zinc-200">Cast:</strong> {movie.cast_list}
              </span>
            </div>

            <div className="mt-6">
              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                onClick={() => setTrailerOpen(true)}
                className="glass-pill inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-white" />
                Watch Official Trailer
              </motion.button>
            </div>
          </div>
        </div>
        </Reveal>

        {/* Showtime Selection */}
        <Reveal delay={0.08}>
        <div className="glass-panel mt-10 rounded-[2rem] p-6 sm:p-8">
          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E50914]">Step 1</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Select Cinema, Date &amp; Screening Time
              </h2>
            </div>

            <div className="glass-pill inline-flex flex-wrap gap-1 rounded-full p-1">
              <button
                onClick={() => setSelectedBranchId('all')}
                className={`relative rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedBranchId === 'all' ? 'text-white' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {selectedBranchId === 'all' && (
                  <motion.span
                    layoutId="branch-filter-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] shadow-lg shadow-[#E50914]/35"
                  />
                )}
                <span className="relative z-10">All Branches</span>
              </button>
              {branches.map((b) => {
                const active = selectedBranchId === b.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBranchId(b.id)}
                    className={`relative rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      active ? 'text-white' : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="branch-filter-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] shadow-lg shadow-[#E50914]/35"
                      />
                    )}
                    <span className="relative z-10">{b.name.replace('CINEMATIC ', '')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Date Selector */}
          <div className="relative z-10 mt-6">
            <label className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Calendar className="h-4 w-4 text-[#E50914]" />
              Choose Screening Date
            </label>
            <div className="flex gap-3 overflow-x-auto pb-2 pt-1">
              {availableDates.map((dateStr) => {
                const { weekday, label } = formatReadableDate(dateStr);
                const active = selectedDate === dateStr;
                return (
                  <motion.button
                    key={dateStr}
                    whileHover={{ y: -3, scale: 1.03 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                    onClick={() => {
                      setSelectedDate(dateStr);
                      setSelectedShowtime(null);
                    }}
                    className={`min-w-[165px] rounded-2xl border px-4 py-3 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#E50914] bg-[#E50914]/25 text-white shadow-[0_10px_28px_-6px_rgba(229,9,20,0.45)] ring-1 ring-white/20'
                        : 'glass-pill text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    <p className="text-xs font-medium text-zinc-400">{weekday}</p>
                    <p className="mt-0.5 font-display text-sm font-bold">{label}</p>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Showtimes by Branch */}
          <div className="relative z-10 mt-8 space-y-6">
            {loadingShowtimes ? (
              <div className="glass-card h-32 animate-pulse rounded-[2rem]" />
            ) : groupedByBranch.length === 0 ? (
              <div className="glass-card rounded-[2rem] p-8 text-center text-zinc-400">
                No screenings scheduled for this date and branch. Try another date or branch.
              </div>
            ) : (
              groupedByBranch.map(([branchId, group]) => (
                <div key={branchId} className="glass-card rounded-[2rem] p-5 sm:p-6">
                  <div className="relative z-10 mb-4 flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#E50914]" />
                    <h3 className="font-display text-lg font-bold text-white">{group.branchName}</h3>
                    <span className="text-xs text-zinc-400">· {group.branchCity}</span>
                  </div>

                  <div className="relative z-10 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                    {group.items.map((st) => {
                      const total = Number(st.total_seats ?? 96);
                      const occupied = Number(st.occupied_seats ?? 0);
                      const available = Math.max(0, total - occupied);
                      const isSelected = selectedShowtime?.id === st.id;

                      return (
                        <motion.button
                          key={st.id}
                          whileHover={available > 0 ? { y: -3, scale: 1.03 } : undefined}
                          whileTap={available > 0 ? { scale: 0.95 } : undefined}
                          transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                          disabled={available === 0}
                          onClick={() => setSelectedShowtime(st)}
                          className={`relative flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                            available === 0
                              ? 'border-white/5 bg-zinc-900/40 opacity-45 cursor-not-allowed'
                              : isSelected
                                ? 'border-[#E50914] bg-[#E50914]/25 shadow-[0_12px_30px_-6px_rgba(229,9,20,0.45)] ring-1 ring-white/20 cursor-pointer'
                                : 'glass-pill hover:border-white/35 cursor-pointer'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span className="font-display text-lg font-bold text-white">{st.start_time}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                st.format === 'IMAX'
                                  ? 'bg-[#D6A84F]/25 text-[#D6A84F]'
                                  : st.format === '3D'
                                    ? 'bg-sky-500/25 text-sky-300'
                                    : 'bg-white/10 text-zinc-200'
                              }`}
                            >
                              {st.format}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-400">Theater {st.theater_number}</p>
                          <p className="mt-1.5 text-[11px] font-semibold text-emerald-400">
                            {available} / {total} seats left
                          </p>
                          {isSelected && (
                            <CheckCircle2 className="absolute -top-2 -right-2 h-5 w-5 fill-[#E50914] text-white" />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Continue CTA */}
          <div className="relative z-10 mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6">
            <div className="text-sm text-zinc-400">
              {selectedShowtime ? (
                <span>
                  Selected:{' '}
                  <strong className="text-white">
                    {selectedShowtime.branch_name} · Theater {selectedShowtime.theater_number} ({selectedShowtime.format}) ·{' '}
                    {selectedShowtime.screening_date} at {selectedShowtime.start_time}
                  </strong>
                </span>
              ) : (
                'Please select a screening time above to enter the 3D Cinema Theater.'
              )}
            </div>
            <motion.button
              whileHover={selectedShowtime ? { scale: 1.03, y: -1 } : undefined}
              whileTap={selectedShowtime ? { scale: 0.95 } : undefined}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              disabled={!selectedShowtime}
              onClick={() => {
                if (selectedShowtime) {
                  navigate(`/reserve/${selectedShowtime.id}`);
                }
              }}
              className={`flex items-center gap-2.5 rounded-full px-8 py-3.5 text-sm font-bold transition ${
                selectedShowtime
                  ? 'btn-glow bg-gradient-to-r from-[#E50914] to-[#FF4048] text-white shadow-xl shadow-[#E50914]/40 ring-1 ring-white/20 cursor-pointer'
                  : 'bg-zinc-800/80 text-zinc-500 cursor-not-allowed'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              Enter 3D Theater &amp; Select Seats
            </motion.button>
          </div>
        </div>
        </Reveal>
      </div>

      <TrailerModal
        isOpen={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        title={movie.title}
        trailerUrl={movie.trailer_url}
      />
    </div>
  );
};
