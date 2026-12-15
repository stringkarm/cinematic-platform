import React, { useMemo, useState } from 'react';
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
  Search,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { CinemaBranch, Movie, Showtime } from '../types';
import { TrailerModal } from '../components/TrailerModal';
import { useReservationStore } from '../store/useReservationStore';

const GENRE_FILTERS = ['All', 'Sci-Fi', 'Action', 'Thriller', 'Drama', 'Romance'];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { notifiedMovieIds, toggleNotifyMovie } = useReservationStore();
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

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

  const filteredNowShowing = useMemo(() => {
    return nowShowing.filter((m) => {
      const matchesGenre =
        selectedGenre === 'All' || m.genre.toLowerCase().includes(selectedGenre.toLowerCase());
      const matchesSearch =
        !searchQuery.trim() ||
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.genre.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesGenre && matchesSearch;
    });
  }, [nowShowing, selectedGenre, searchQuery]);

  const getMovieShowtimes = (movieId: number) => {
    const uniqueTimes = Array.from(
      new Set(showtimes.filter((s) => s.movie_id === movieId).map((s) => s.start_time))
    );
    return uniqueTimes.slice(0, 4);
  };

  return (
    <div className="min-h-screen">
      {/* Featured Hero */}
      {featured && (
        <section className="relative -mt-16 min-h-[82vh] w-full overflow-hidden flex items-end pb-20 pt-32">
          <div
            className="absolute inset-0 bg-cover bg-center scale-105 transition-transform duration-1000"
            style={{ backgroundImage: `url(${featured.backdrop_url})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/65 to-[#08090D]/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#08090D] via-[#08090D]/70 to-transparent" />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="glass-panel max-w-2xl rounded-3xl p-6 sm:p-8"
            >
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E50914]/40 bg-[#E50914]/20 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#FF4048]">
                <Sparkles className="h-3.5 w-3.5" />
                Featured in 3D &amp; IMAX Laser
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl leading-[1.08]">
                {featured.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs text-zinc-200">
                <span className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold text-[#D6A84F]">
                  <Star className="h-3.5 w-3.5 fill-[#D6A84F] text-[#D6A84F]" />
                  {featured.rating} / 10
                </span>
                <span className="glass-pill rounded-full px-3 py-1 font-semibold">
                  {featured.age_rating}
                </span>
                <span className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-1">
                  <Clock className="h-3.5 w-3.5 text-zinc-300" />
                  {featured.duration_minutes} mins
                </span>
                <span className="glass-pill rounded-full px-3 py-1 text-zinc-300">{featured.genre}</span>
              </div>

              <p className="mt-4 text-sm sm:text-base leading-relaxed text-zinc-300 line-clamp-3">
                {featured.synopsis}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => navigate(`/movies/${featured.id}`)}
                  className="flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-[#E50914]/35 cursor-pointer"
                >
                  <Ticket className="h-4 w-4" />
                  Book Tickets &amp; Preview 3D Seats
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setTrailerMovie(featured)}
                  className="glass-pill flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/15 cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-white" />
                  Watch Trailer
                </motion.button>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* 3D Experience Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <motion.div
          whileHover={{ y: -2 }}
          className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E50914]/20 border border-[#E50914]/40 text-[#FF4048]">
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
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => navigate(`/movies/${featured.id}`)}
              className="glass-pill shrink-0 flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-[#FF4048] hover:text-white transition cursor-pointer"
            >
              Try 3D Seat View <ChevronRight className="h-4 w-4" />
            </motion.button>
          )}
        </motion.div>
      </section>

      {/* Now Showing */}
      <section id="now-showing" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E50914]">In Theaters Today</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">Now Showing</h2>
          </div>

          {/* Interactive Search & Genre Filter Pills */}
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <div className="relative">
              <Search className="absolute left-4 top-3 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movies..."
                className="glass-input w-full sm:w-56 rounded-full py-2.5 pl-10 pr-4 text-xs text-white placeholder-zinc-400"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {GENRE_FILTERS.map((genre) => {
                const active = selectedGenre === genre;
                return (
                  <motion.button
                    key={genre}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedGenre(genre)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#E50914] text-white shadow-lg shadow-[#E50914]/30'
                        : 'glass-pill text-zinc-300 hover:text-white'
                    }`}
                  >
                    {genre}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {loadingMovies ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass-card h-[460px] animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : filteredNowShowing.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center text-sm text-zinc-400">
            No movies match your filter. Try selecting "All" or clearing your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {filteredNowShowing.map((movie, idx) => {
              const times = getMovieShowtimes(movie.id);
              return (
                <motion.div
                  key={movie.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -6 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.04 }}
                  className="glass-card group flex flex-col overflow-hidden rounded-3xl transition-all hover:border-[#E50914]/50 hover:shadow-2xl hover:shadow-[#E50914]/15"
                >
                  <div
                    onClick={() => navigate(`/movies/${movie.id}`)}
                    className="relative aspect-[16/10] w-full overflow-hidden rounded-t-3xl cursor-pointer"
                  >
                    <img
                      src={movie.poster_url}
                      alt={movie.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0E1018] via-transparent to-black/30" />
                    <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                      <span className="glass-pill rounded-full px-3 py-1 text-xs font-bold text-white">
                        {movie.age_rating}
                      </span>
                      <span className="glass-pill flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold text-[#D6A84F]">
                        <Star className="h-3 w-3 fill-[#D6A84F]" />
                        {movie.rating}
                      </span>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.12 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setTrailerMovie(movie);
                      }}
                      title="Watch Trailer"
                      className="glass-pill absolute bottom-3.5 right-3.5 flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:bg-[#E50914] cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-white" />
                    </motion.button>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span className="rounded-full bg-white/5 px-2.5 py-0.5">{movie.genre}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {movie.duration_minutes}m
                      </span>
                    </div>
                    <h3
                      onClick={() => navigate(`/movies/${movie.id}`)}
                      className="mt-2.5 font-display text-xl font-bold text-white group-hover:text-[#FF4048] transition-colors cursor-pointer"
                    >
                      {movie.title}
                    </h3>

                    {times.length > 0 && (
                      <div className="mt-4">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                          Today’s Showtimes
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {times.map((t) => (
                            <button
                              key={t}
                              onClick={() => navigate(`/movies/${movie.id}`)}
                              className="glass-pill rounded-full px-3 py-1 text-xs font-semibold text-zinc-200 hover:border-[#E50914] hover:text-white transition cursor-pointer"
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-auto pt-5">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigate(`/movies/${movie.id}`)}
                        className="w-full rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] py-3 text-sm font-bold text-white shadow-lg shadow-[#E50914]/25 cursor-pointer"
                      >
                        Book Now
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Coming Soon */}
      <section id="coming-soon" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-6 sm:p-10">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D6A84F]">Upcoming Releases</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">Coming Soon</h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {comingSoon.map((movie) => {
              const isNotified = notifiedMovieIds.includes(movie.id);
              return (
                <motion.div
                  key={movie.id}
                  whileHover={{ y: -4 }}
                  className="glass-card flex flex-col overflow-hidden rounded-3xl"
                >
                  <div className="relative aspect-[16/9] overflow-hidden rounded-t-3xl">
                    <img src={movie.poster_url} alt={movie.title} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0E1018] via-transparent to-transparent" />
                    <span className="glass-pill absolute top-3.5 left-3.5 flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-[#D6A84F]">
                      <Calendar className="h-3.5 w-3.5" />
                      {movie.release_date}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs text-zinc-400">{movie.genre}</p>
                    <h3 className="mt-1 font-display text-lg font-bold text-white">{movie.title}</h3>
                    <p className="mt-2 text-sm text-zinc-400 line-clamp-3">{movie.synopsis}</p>
                    <div className="mt-auto pt-5 flex gap-2.5">
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => toggleNotifyMovie(movie.id)}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-full border py-2.5 text-xs font-bold transition cursor-pointer ${
                          isNotified
                            ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                            : 'glass-pill text-white hover:bg-white/15'
                        }`}
                      >
                        {isNotified ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                        {isNotified ? 'Notified' : 'Notify Me'}
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => setTrailerMovie(movie)}
                        className="glass-pill rounded-full px-4 py-2.5 text-zinc-200 hover:text-white cursor-pointer"
                        title="Watch Trailer"
                      >
                        <Play className="h-4 w-4" />
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cinema Branches */}
      <section id="cinemas" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E50914]">Luxury Locations</p>
          <h2 className="mt-1 font-display text-3xl font-bold text-white">Our Cinema Branches</h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {branches.map((branch) => (
            <motion.div
              key={branch.id}
              whileHover={{ y: -5 }}
              className="glass-card overflow-hidden rounded-3xl transition hover:border-white/25"
            >
              <div className="h-44 overflow-hidden relative rounded-t-3xl">
                <img src={branch.image_url} alt={branch.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0E1018] via-transparent to-transparent" />
                <span className="glass-pill absolute bottom-3 left-4 rounded-full px-3 py-1 text-xs font-semibold text-zinc-100">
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
                      className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-zinc-200"
                    >
                      T{t.theater_number} · {t.format}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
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
