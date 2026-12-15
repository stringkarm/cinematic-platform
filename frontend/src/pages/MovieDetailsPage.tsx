import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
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

  // Group filtered showtimes by branch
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
        <div className="h-96 animate-pulse rounded-2xl bg-[#181B24]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#08090D] pb-20">
      {/* Backdrop Header */}
      <div className="relative h-[42vh] min-h-[320px] w-full overflow-hidden">
        <img src={movie.backdrop_url} alt={movie.title} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/70 to-[#08090D]/30" />
        <div className="absolute top-6 left-4 sm:left-8">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-sm font-medium text-white backdrop-blur-md hover:bg-black/80 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Movies
          </button>
        </div>
      </div>

      {/* Movie Info + Poster */}
      <div className="mx-auto -mt-36 max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Poster */}
          <div className="w-56 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#181B24] shadow-2xl mx-auto lg:mx-0">
            <img src={movie.poster_url} alt={movie.title} className="aspect-[2/3] w-full object-cover" />
          </div>

          {/* Details */}
          <div className="flex-1 pt-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
              <span className="rounded-md bg-[#E50914] px-2.5 py-1 text-white">{movie.age_rating}</span>
              <span className="rounded-md border border-white/15 bg-[#181B24] px-2.5 py-1 text-zinc-200">
                {movie.genre}
              </span>
              <span className="flex items-center gap-1 rounded-md border border-[#D6A84F]/40 bg-[#D6A84F]/10 px-2.5 py-1 text-[#D6A84F]">
                <Star className="h-3.5 w-3.5 fill-[#D6A84F]" />
                {movie.rating} / 10
              </span>
            </div>

            <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl">
              {movie.title}
            </h1>

            <div className="mt-4 flex flex-wrap gap-6 text-sm text-zinc-300">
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
              <button
                onClick={() => setTrailerOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-white" />
                Watch Official Trailer
              </button>
            </div>
          </div>
        </div>

        {/* Showtime Selection */}
        <div className="mt-14 rounded-2xl border border-white/10 bg-[#11131A] p-6 sm:p-8 shadow-2xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E50914]">Step 1</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Select Cinema, Date &amp; Screening Time
              </h2>
            </div>

            {/* Branch Filter */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedBranchId('all')}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  selectedBranchId === 'all'
                    ? 'bg-[#E50914] text-white'
                    : 'border border-white/10 bg-[#181B24] text-zinc-300 hover:text-white'
                }`}
              >
                All Branches
              </button>
              {branches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelectedBranchId(b.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    selectedBranchId === b.id
                      ? 'bg-[#E50914] text-white'
                      : 'border border-white/10 bg-[#181B24] text-zinc-300 hover:text-white'
                  }`}
                >
                  {b.name.replace('CINEMATIC ', '')}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Date Selector */}
          <div className="mt-6">
            <label className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Calendar className="h-4 w-4 text-[#E50914]" />
              Choose Screening Date
            </label>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {availableDates.map((dateStr) => {
                const { weekday, label } = formatReadableDate(dateStr);
                const active = selectedDate === dateStr;
                return (
                  <button
                    key={dateStr}
                    onClick={() => {
                      setSelectedDate(dateStr);
                      setSelectedShowtime(null);
                    }}
                    className={`min-w-[160px] rounded-xl border px-4 py-3 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#E50914] bg-[#E50914]/15 text-white shadow-lg shadow-[#E50914]/15'
                        : 'border-white/10 bg-[#181B24] text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-medium text-zinc-400">{weekday}</p>
                    <p className="mt-0.5 font-display text-sm font-bold">{label}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Showtimes by Branch */}
          <div className="mt-8 space-y-6">
            {loadingShowtimes ? (
              <div className="h-32 animate-pulse rounded-xl bg-[#181B24]" />
            ) : groupedByBranch.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#181B24] p-8 text-center text-zinc-400">
                No screenings scheduled for this date and branch. Try another date or branch.
              </div>
            ) : (
              groupedByBranch.map(([branchId, group]) => (
                <div key={branchId} className="rounded-xl border border-white/10 bg-[#181B24]/70 p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#E50914]" />
                    <h3 className="font-display text-lg font-bold text-white">{group.branchName}</h3>
                    <span className="text-xs text-zinc-400">· {group.branchCity}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                    {group.items.map((st) => {
                      const total = Number(st.total_seats ?? 96);
                      const occupied = Number(st.occupied_seats ?? 0);
                      const available = Math.max(0, total - occupied);
                      const isSelected = selectedShowtime?.id === st.id;

                      return (
                        <button
                          key={st.id}
                          disabled={available === 0}
                          onClick={() => setSelectedShowtime(st)}
                          className={`relative flex flex-col items-start rounded-xl border p-3.5 text-left transition cursor-pointer ${
                            available === 0
                              ? 'border-white/5 bg-zinc-900/50 opacity-50 cursor-not-allowed'
                              : isSelected
                                ? 'border-[#E50914] bg-[#E50914]/20 shadow-lg shadow-[#E50914]/20'
                                : 'border-white/10 bg-[#11131A] hover:border-white/30'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span className="font-display text-lg font-bold text-white">{st.start_time}</span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                st.format === 'IMAX'
                                  ? 'bg-[#D6A84F]/20 text-[#D6A84F]'
                                  : st.format === '3D'
                                    ? 'bg-sky-500/20 text-sky-400'
                                    : 'bg-zinc-700/60 text-zinc-200'
                              }`}
                            >
                              {st.format}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-400">Theater {st.theater_number}</p>
                          <p className="mt-1.5 text-[11px] font-medium text-emerald-400">
                            {available} / {total} seats left
                          </p>
                          {isSelected && (
                            <CheckCircle2 className="absolute -top-2 -right-2 h-5 w-5 fill-[#E50914] text-white" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Continue CTA */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6">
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
            <button
              disabled={!selectedShowtime}
              onClick={() => {
                if (selectedShowtime) {
                  navigate(`/reserve/${selectedShowtime.id}`);
                }
              }}
              className={`flex items-center gap-2.5 rounded-xl px-7 py-3.5 text-sm font-semibold transition ${
                selectedShowtime
                  ? 'bg-[#E50914] text-white shadow-xl shadow-[#E50914]/30 hover:bg-[#FF4048] cursor-pointer'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              Enter 3D Theater &amp; Select Seats
            </button>
          </div>
        </div>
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
