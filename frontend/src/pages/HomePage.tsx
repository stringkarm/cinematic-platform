import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Play,
  Ticket,
  Star,
  Clock,
  Calendar,
  MapPin,
  Bell,
  BellRing,
  Sparkles,
  ChevronRight,
  MonitorPlay,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { CinemaBranch, Movie, Showtime } from '../types';
import { TrailerModal } from '../components/TrailerModal';
import { useReservationStore } from '../store/useReservationStore';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { notifiedMovieIds, toggleNotifyMovie } = useReservationStore();
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);

  const { data: movies = [], isLoading: loadingMovies } = useQuery<Movie[]>({
    queryKey: ['movies'],
    queryFn: () => apiFetch('/movies'),
  });

  const { data: showtimes = [] } = useQuery<Showtime[]>({
    queryKey: ['showtimes-all'],
    queryFn: () => apiFetch('/showtimes'),
  });

  const { data: branches = [] } = useQuery<CinemaBranch[]>({
    queryKey: ['branches'],
    queryFn: () => apiFetch('/cinemas/branches'),
  });

  const nowShowing = movies.filter((m) => m.status === 'now_showing');
  const comingSoon = movies.filter((m) => m.status === 'coming_soon');
  const featured = movies.find((m) => Boolean(m.is_featured)) || nowShowing[0];

  const getMovieShowtimes = (movieId: number) => {
    const uniqueTimes = Array.from(
      new Set(showtimes.filter((s) => s.movie_id === movieId).map((s) => s.start_time))
    );
    return uniqueTimes.slice(0, 4);
  };

  return (
    <div className="min-h-screen bg-[#08090D]">
      {/* Featured Hero */}
      {featured && (
        <section className="relative min-h-[78vh] w-full overflow-hidden flex items-end pb-16 pt-24">
          <div
            className="absolute inset-0 bg-cover bg-center scale-105 transition-transform duration-1000"
            style={{ backgroundImage: `url(${featured.backdrop_url})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/70 to-[#08090D]/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#08090D] via-[#08090D]/75 to-transparent" />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-2xl"
            >
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E50914]/40 bg-[#E50914]/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[#FF4048] backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" />
                Featured in 3D &amp; IMAX Laser
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.08]">
                {featured.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-zinc-300">
                <span className="flex items-center gap-1.5 font-semibold text-[#D6A84F]">
                  <Star className="h-4 w-4 fill-[#D6A84F] text-[#D6A84F]" />
                  {featured.rating} / 10
                </span>
                <span className="rounded border border-white/20 px-2 py-0.5 text-xs font-medium">
                  {featured.age_rating}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-zinc-400" />
                  {featured.duration_minutes} mins
                </span>
                <span className="text-zinc-400">{featured.genre}</span>
              </div>

              <p className="mt-4 text-base leading-relaxed text-zinc-300 line-clamp-3">
                {featured.synopsis}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={() => navigate(`/movies/${featured.id}`)}
                  className="flex items-center gap-2.5 rounded-xl bg-[#E50914] px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-[#E50914]/30 transition hover:bg-[#FF4048] cursor-pointer"
                >
                  <Ticket className="h-4 w-4" />
                  Book Tickets &amp; Preview 3D Seats
                </button>
                <button
                  onClick={() => setTrailerMovie(featured)}
                  className="flex items-center gap-2.5 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20 cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-white" />
                  Watch Trailer
                </button>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* 3D Experience Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6 relative z-20">
        <div className="rounded-2xl border border-white/10 bg-gradient-to-r from-[#181B24]/95 via-[#11131A]/95 to-[#181B24]/95 p-5 sm:p-6 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E50914]/15 border border-[#E50914]/30 text-[#E50914]">
              <MonitorPlay className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Real-Time 3D Seat Perspective Preview
              </h2>
              <p className="text-sm text-zinc-400">
                Explore our virtual theater in 3D and preview the exact screen sightline from any seat before you book.
              </p>
            </div>
          </div>
          {featured && (
            <button
              onClick={() => navigate(`/movies/${featured.id}`)}
              className="shrink-0 flex items-center gap-1.5 text-sm font-semibold text-[#FF4048] hover:text-white transition cursor-pointer"
            >
              Try 3D Seat View <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Now Showing */}
      <section id="now-showing" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E50914]">In Theaters Today</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">Now Showing</h2>
          </div>
          <span className="text-sm text-zinc-400">{nowShowing.length} films playing</span>
        </div>

        {loadingMovies ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-[460px] animate-pulse rounded-2xl bg-[#181B24]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {nowShowing.map((movie, idx) => {
              const times = getMovieShowtimes(movie.id);
              return (
                <motion.div
                  key={movie.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.05 }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#181B24] transition-all hover:border-[#E50914]/50 hover:shadow-2xl hover:shadow-[#E50914]/10"
                >
                  <div
                    onClick={() => navigate(`/movies/${movie.id}`)}
                    className="relative aspect-[16/10] w-full overflow-hidden cursor-pointer"
                  >
                    <img
                      src={movie.poster_url}
                      alt={movie.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#181B24] via-transparent to-black/30" />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="rounded-md bg-black/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
                        {movie.age_rating}
                      </span>
                      <span className="flex items-center gap-1 rounded-md bg-black/75 px-2.5 py-1 text-xs font-semibold text-[#D6A84F] backdrop-blur-md">
                        <Star className="h-3 w-3 fill-[#D6A84F]" />
                        {movie.rating}
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setTrailerMovie(movie);
                      }}
                      title="Watch Trailer"
                      className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-md transition hover:bg-[#E50914] cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-white" />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>{movie.genre}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {movie.duration_minutes}m
                      </span>
                    </div>
                    <h3
                      onClick={() => navigate(`/movies/${movie.id}`)}
                      className="mt-1.5 font-display text-xl font-bold text-white group-hover:text-[#FF4048] transition-colors cursor-pointer"
                    >
                      {movie.title}
                    </h3>

                    {times.length > 0 && (
                      <div className="mt-4">
                        <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                          Today’s Showtimes
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {times.map((t) => (
                            <span
                              key={t}
                              className="rounded-md border border-white/10 bg-[#11131A] px-2.5 py-1 text-xs font-medium text-zinc-300"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-auto pt-5">
                      <button
                        onClick={() => navigate(`/movies/${movie.id}`)}
                        className="w-full rounded-xl bg-[#E50914] py-2.5 text-sm font-semibold text-white transition hover:bg-[#FF4048] cursor-pointer"
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Coming Soon */}
      <section id="coming-soon" className="border-t border-white/5 bg-[#11131A]/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6A84F]">Upcoming Releases</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">Coming Soon</h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {comingSoon.map((movie) => {
              const isNotified = notifiedMovieIds.includes(movie.id);
              return (
                <div
                  key={movie.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#181B24]"
                >
                  <div className="relative aspect-[16/9] overflow-hidden">
                    <img src={movie.poster_url} alt={movie.title} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#181B24] via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-xs font-medium text-[#D6A84F] backdrop-blur-md">
                      <Calendar className="h-3.5 w-3.5" />
                      {movie.release_date}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs text-zinc-400">{movie.genre}</p>
                    <h3 className="mt-1 font-display text-lg font-bold text-white">{movie.title}</h3>
                    <p className="mt-2 text-sm text-zinc-400 line-clamp-3">{movie.synopsis}</p>
                    <div className="mt-auto pt-5 flex gap-2.5">
                      <button
                        onClick={() => toggleNotifyMovie(movie.id)}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition cursor-pointer ${
                          isNotified
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                            : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                        }`}
                      >
                        {isNotified ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                        {isNotified ? 'Notified' : 'Notify Me'}
                      </button>
                      <button
                        onClick={() => setTrailerMovie(movie)}
                        className="rounded-xl border border-white/15 px-3.5 py-2.5 text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
                        title="Watch Trailer"
                      >
                        <Play className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cinema Branches */}
      <section id="cinemas" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E50914]">Luxury Locations</p>
          <h2 className="mt-1 font-display text-3xl font-bold text-white">Our Cinema Branches</h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {branches.map((branch) => (
            <div
              key={branch.id}
              className="overflow-hidden rounded-2xl border border-white/10 bg-[#181B24] transition hover:border-white/25"
            >
              <div className="h-44 overflow-hidden relative">
                <img src={branch.image_url} alt={branch.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#181B24] via-transparent to-transparent" />
                <span className="absolute bottom-3 left-4 rounded-md bg-black/70 px-2.5 py-1 text-xs font-medium text-zinc-200 backdrop-blur-md">
                  {branch.theaters.length} Luxury Theaters
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-display text-lg font-bold text-white">{branch.name}</h3>
                <p className="mt-1.5 flex items-start gap-1.5 text-sm text-zinc-400">
                  <MapPin className="h-4 w-4 shrink-0 text-[#E50914] mt-0.5" />
                  {branch.address}
                </p>
                <p className="mt-3 text-xs text-zinc-400 leading-relaxed">{branch.amenities}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {branch.theaters.map((t) => (
                    <span
                      key={t.id}
                      className="rounded border border-white/10 bg-[#11131A] px-2 py-0.5 text-[11px] font-medium text-zinc-300"
                    >
                      T{t.theater_number} · {t.format}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <TrailerModal
        isOpen={Boolean(trailerMovie)}
        onClose={() => setTrailerMovie(null)}
        title={trailerMovie?.title || ''}
        trailerUrl={trailerMovie?.trailer_url || ''}
      />
    </div>
  );
};
