import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Film,
  CalendarPlus,
  TicketCheck,
  Building2,
  Trash2,
  Plus,
  Search,
  QrCode,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { CinemaBranch, Movie, Reservation, SeatCategory } from '../types';
import { useReservationStore } from '../store/useReservationStore';

interface AnalyticsData {
  totalReservations: number;
  totalRevenue: number;
  occupiedSeats: number;
  availableSeats: number;
  popularMovies: Array<{ id: number; title: string; bookings: number; revenue: number }>;
  popularSchedules: Array<{
    id: number;
    screening_date: string;
    start_time: string;
    format: string;
    movie_title: string;
    branch_name: string;
    bookings: number;
  }>;
}

export const AdminDashboardPage: React.FC = () => {
  const { user, addToast } = useReservationStore();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'analytics' | 'movies' | 'showtimes' | 'reservations' | 'cinemas'>('analytics');
  const [resSearch, setResSearch] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [verifiedRes, setVerifiedRes] = useState<Reservation | null>(null);

  // New Movie Form
  const [newMovie, setNewMovie] = useState({
    title: '',
    genre: 'Sci-Fi / Action',
    duration_minutes: 125,
    age_rating: 'PG-13',
    rating: 8.5,
    release_date: new Date().toISOString().split('T')[0],
    status: 'now_showing' as 'now_showing' | 'coming_soon',
    director: '',
    cast_list: '',
    synopsis: '',
    poster_url: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=85',
    backdrop_url: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=85',
    trailer_url: 'https://www.youtube.com/embed/ScMzIvxBSi4',
  });

  // New Showtime Form
  const [newShowtime, setNewShowtime] = useState({
    movie_id: 1,
    theater_id: 1,
    screening_date: new Date().toISOString().split('T')[0],
    start_time: '14:30',
    end_time: '17:00',
    format: 'IMAX' as '2D' | '3D' | 'IMAX' | '4DX',
  });

  const { data: analytics } = useQuery<AnalyticsData>({
    queryKey: ['admin-analytics'],
    queryFn: () => apiFetch('/admin/analytics'),
    enabled: user?.role === 'admin',
  });

  const { data: movies = [] } = useQuery<Movie[]>({
    queryKey: ['movies'],
    queryFn: () => apiFetch('/movies'),
  });

  const { data: branches = [] } = useQuery<CinemaBranch[]>({
    queryKey: ['branches'],
    queryFn: () => apiFetch('/cinemas/branches'),
  });

  const { data: seatCategories = [] } = useQuery<SeatCategory[]>({
    queryKey: ['seat-categories'],
    queryFn: () => apiFetch('/cinemas/seat-categories'),
  });

  const { data: adminReservations = [] } = useQuery<Reservation[]>({
    queryKey: ['admin-reservations', resSearch],
    queryFn: () => apiFetch(`/admin/reservations?q=${encodeURIComponent(resSearch)}`),
    enabled: user?.role === 'admin',
  });

  if (user?.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h2 className="font-display text-2xl font-bold text-white">Staff Access Required</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Please sign in with the Staff Admin account to manage movies, theaters, showtimes, and reservations.
        </p>
      </div>
    );
  }

  const handleCreateMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/movies', {
        method: 'POST',
        body: JSON.stringify(newMovie),
      });
      addToast('success', `Added "${newMovie.title}"`);
      queryClient.invalidateQueries({ queryKey: ['movies'] });
      setNewMovie({ ...newMovie, title: '', director: '', cast_list: '', synopsis: '' });
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to create movie');
    }
  };

  const handleDeleteMovie = async (id: number) => {
    try {
      await apiFetch(`/admin/movies/${id}`, { method: 'DELETE' });
      addToast('info', 'Movie deleted.');
      queryClient.invalidateQueries({ queryKey: ['movies'] });
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete movie');
    }
  };

  const handleCreateShowtime = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/showtimes', {
        method: 'POST',
        body: JSON.stringify(newShowtime),
      });
      addToast('success', 'Showtime scheduled successfully!');
      queryClient.invalidateQueries({ queryKey: ['showtimes-all'] });
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to schedule showtime');
    }
  };

  const handleVerifyQr = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let code = qrInput.trim();
      if (code.startsWith('{')) {
        const parsed = JSON.parse(code);
        code = parsed.ref || code;
      }
      const res = await apiFetch<Reservation>(`/reservations/ref/${encodeURIComponent(code)}`);
      setVerifiedRes(res);
      addToast('success', `Verified ticket ${res.reference_code}`);
    } catch (err: unknown) {
      setVerifiedRes(null);
      addToast('error', err instanceof Error ? err.message : 'Invalid QR / reference code');
    }
  };

  const handleUpdateCategoryPrice = async (id: number, price: number) => {
    try {
      await apiFetch(`/admin/seat-categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ price }),
      });
      addToast('success', 'Seat category price updated.');
      queryClient.invalidateQueries({ queryKey: ['seat-categories'] });
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update price');
    }
  };

  const allTheaters = branches.flatMap((b) =>
    b.theaters.map((t) => ({ ...t, branchName: b.name }))
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6A84F]">Staff Operations</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Cinema Admin Dashboard</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            { id: 'movies', label: 'Movies', icon: Film },
            { id: 'showtimes', label: 'Showtimes', icon: CalendarPlus },
            { id: 'reservations', label: 'Reservations & QR', icon: TicketCheck },
            { id: 'cinemas', label: 'Cinemas & Pricing', icon: Building2 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#E50914] text-white'
                    : 'border border-white/10 bg-[#181B24] text-zinc-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ANALYTICS */}
      {activeTab === 'analytics' && analytics && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-[#181B24] p-5">
              <p className="text-xs text-zinc-400">Total Revenue</p>
              <p className="mt-2 font-display text-3xl font-bold text-[#D6A84F]">
                ₱{analytics.totalRevenue.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#181B24] p-5">
              <p className="text-xs text-zinc-400">Confirmed Reservations</p>
              <p className="mt-2 font-display text-3xl font-bold text-white">{analytics.totalReservations}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#181B24] p-5">
              <p className="text-xs text-zinc-400">Occupied Seats</p>
              <p className="mt-2 font-display text-3xl font-bold text-[#FF4048]">{analytics.occupiedSeats}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#181B24] p-5">
              <p className="text-xs text-zinc-400">Available Seats (All Showtimes)</p>
              <p className="mt-2 font-display text-3xl font-bold text-emerald-400">
                {analytics.availableSeats.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#181B24] p-6">
              <h3 className="font-display text-lg font-bold text-white mb-4">Popular Movies</h3>
              <div className="space-y-3">
                {analytics.popularMovies.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-xl bg-[#11131A] p-3 text-sm">
                    <span className="font-semibold text-white">{m.title}</span>
                    <span className="text-xs text-zinc-400">
                      {m.bookings} bookings · <strong className="text-[#D6A84F]">₱{Number(m.revenue).toLocaleString()}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#181B24] p-6">
              <h3 className="font-display text-lg font-bold text-white mb-4">Top Cinema Schedules</h3>
              <div className="space-y-3">
                {analytics.popularSchedules.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-xl bg-[#11131A] p-3 text-xs">
                    <div>
                      <p className="font-semibold text-white">{s.movie_title}</p>
                      <p className="text-zinc-400">
                        {s.branch_name} · {s.screening_date} {s.start_time} ({s.format})
                      </p>
                    </div>
                    <span className="rounded-lg bg-[#E50914]/20 px-2.5 py-1 font-bold text-[#FF4048]">
                      {s.bookings} bookings
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MOVIES */}
      {activeTab === 'movies' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form onSubmit={handleCreateMovie} className="lg:col-span-5 space-y-3 rounded-2xl border border-white/10 bg-[#181B24] p-6">
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#E50914]" /> Add New Movie
            </h3>
            <input
              required
              placeholder="Movie Title"
              value={newMovie.title}
              onChange={(e) => setNewMovie({ ...newMovie, title: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2.5 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Genre"
                value={newMovie.genre}
                onChange={(e) => setNewMovie({ ...newMovie, genre: e.target.value })}
                className="rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2.5 text-sm text-white"
              />
              <input
                type="number"
                required
                placeholder="Duration (min)"
                value={newMovie.duration_minutes}
                onChange={(e) => setNewMovie({ ...newMovie, duration_minutes: Number(e.target.value) })}
                className="rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Director"
                value={newMovie.director}
                onChange={(e) => setNewMovie({ ...newMovie, director: e.target.value })}
                className="rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2.5 text-sm text-white"
              />
              <select
                value={newMovie.status}
                onChange={(e) => setNewMovie({ ...newMovie, status: e.target.value as 'now_showing' | 'coming_soon' })}
                className="rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2.5 text-sm text-white"
              >
                <option value="now_showing">Now Showing</option>
                <option value="coming_soon">Coming Soon</option>
              </select>
            </div>
            <input
              required
              placeholder="Cast (comma separated)"
              value={newMovie.cast_list}
              onChange={(e) => setNewMovie({ ...newMovie, cast_list: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2.5 text-sm text-white"
            />
            <textarea
              required
              rows={3}
              placeholder="Synopsis"
              value={newMovie.synopsis}
              onChange={(e) => setNewMovie({ ...newMovie, synopsis: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2.5 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#E50914] py-3 text-sm font-semibold text-white hover:bg-[#FF4048] cursor-pointer"
            >
              Publish Movie
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {movies.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#181B24] p-4">
                <div className="flex items-center gap-3.5">
                  <img src={m.poster_url} alt={m.title} className="h-16 w-12 rounded-lg object-cover" />
                  <div>
                    <h4 className="font-display font-bold text-white">{m.title}</h4>
                    <p className="text-xs text-zinc-400">
                      {m.genre} · {m.duration_minutes}m · <span className="uppercase text-[#D6A84F]">{m.status.replace('_', ' ')}</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteMovie(m.id)}
                  className="rounded-lg p-2 text-zinc-400 hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
                  title="Delete Movie"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SHOWTIMES */}
      {activeTab === 'showtimes' && (
        <form onSubmit={handleCreateShowtime} className="max-w-2xl space-y-4 rounded-2xl border border-white/10 bg-[#181B24] p-6">
          <h3 className="font-display text-lg font-bold text-white">
            Schedule Screening (With Overlap Protection)
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Movie</label>
              <select
                value={newShowtime.movie_id}
                onChange={(e) => setNewShowtime({ ...newShowtime, movie_id: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3 py-2.5 text-sm text-white"
              >
                {movies.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Cinema &amp; Theater</label>
              <select
                value={newShowtime.theater_id}
                onChange={(e) => setNewShowtime({ ...newShowtime, theater_id: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3 py-2.5 text-sm text-white"
              >
                {allTheaters.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.branchName} · {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Screening Date</label>
              <input
                type="date"
                value={newShowtime.screening_date}
                onChange={(e) => setNewShowtime({ ...newShowtime, screening_date: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Format</label>
              <select
                value={newShowtime.format}
                onChange={(e) => setNewShowtime({ ...newShowtime, format: e.target.value as '2D' | '3D' | 'IMAX' | '4DX' })}
                className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3 py-2.5 text-sm text-white"
              >
                <option value="2D">2D</option>
                <option value="3D">3D</option>
                <option value="IMAX">IMAX</option>
                <option value="4DX">4DX</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Start Time</label>
              <input
                type="time"
                value={newShowtime.start_time}
                onChange={(e) => setNewShowtime({ ...newShowtime, start_time: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">End Time</label>
              <input
                type="time"
                value={newShowtime.end_time}
                onChange={(e) => setNewShowtime({ ...newShowtime, end_time: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#11131A] px-3 py-2.5 text-sm text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#E50914] px-6 py-3 text-sm font-semibold text-white hover:bg-[#FF4048] cursor-pointer"
          >
            Create Showtime
          </button>
        </form>
      )}

      {/* RESERVATIONS & QR VERIFICATION */}
      {activeTab === 'reservations' && (
        <div className="space-y-6">
          {/* QR Verifier */}
          <form onSubmit={handleVerifyQr} className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-white/10 bg-[#181B24] p-5">
            <div className="relative flex-1">
              <QrCode className="absolute left-3.5 top-3 h-4 w-4 text-[#D6A84F]" />
              <input
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="Verify QR payload or Reference Code (e.g. CIN-849201)"
                className="w-full rounded-xl border border-white/10 bg-[#11131A] py-2.5 pl-10 pr-4 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#D6A84F] px-5 py-2.5 text-sm font-bold text-black hover:bg-[#e7be6a] cursor-pointer"
            >
              Verify Ticket
            </button>
          </form>

          {verifiedRes && (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
              <p className="font-bold text-emerald-300">
                VALID TICKET: {verifiedRes.reference_code} · {verifiedRes.customer_name}
              </p>
              <p className="text-zinc-200 mt-1">
                {verifiedRes.movie_title} · {verifiedRes.branch_name} ({verifiedRes.screening_date} {verifiedRes.start_time}) · Seats:{' '}
                {verifiedRes.seats.map((s) => s.seat_code).join(', ')}
              </p>
            </div>
          )}

          {/* Search all */}
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
            <input
              value={resSearch}
              onChange={(e) => setResSearch(e.target.value)}
              placeholder="Search by customer name, email, or reference..."
              className="w-full rounded-xl border border-white/10 bg-[#181B24] py-2.5 pl-10 pr-4 text-sm text-white"
            />
          </div>

          <div className="space-y-3">
            {adminReservations.map((r) => (
              <div key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#181B24] p-4 text-sm">
                <div>
                  <p className="font-mono text-xs font-bold text-[#FF4048]">
                    {r.reference_code} · <span className="uppercase">{r.status}</span>
                  </p>
                  <p className="font-bold text-white mt-0.5">
                    {r.customer_name} ({r.customer_email})
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {r.movie_title} · {r.branch_name} · {r.screening_date} {r.start_time} · Seats:{' '}
                    {r.seats.map((s) => s.seat_code).join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-display font-bold text-white">₱{Number(r.total_amount).toLocaleString()}</span>
                  {r.status === 'confirmed' && (
                    <button
                      onClick={async () => {
                        await apiFetch(`/reservations/${r.id}/cancel`, { method: 'PATCH' });
                        addToast('info', `Cancelled ${r.reference_code}`);
                        queryClient.invalidateQueries({ queryKey: ['admin-reservations'] });
                      }}
                      className="flex items-center gap-1 rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/15 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CINEMAS & PRICING */}
      {activeTab === 'cinemas' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#181B24] p-6">
            <h3 className="font-display text-lg font-bold text-white mb-4">Seat Category Pricing</h3>
            <div className="space-y-3">
              {seatCategories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between rounded-xl bg-[#11131A] p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="h-4 w-4 rounded" style={{ backgroundColor: cat.color_hex }} />
                    <div>
                      <p className="text-sm font-bold text-white">{cat.name}</p>
                      <p className="text-xs text-zinc-400">{cat.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-400">₱</span>
                    <input
                      type="number"
                      defaultValue={cat.price}
                      onBlur={(e) => {
                        const val = Number(e.target.value);
                        if (val !== cat.price) handleUpdateCategoryPrice(cat.id, val);
                      }}
                      className="w-20 rounded-lg border border-white/10 bg-[#181B24] px-2.5 py-1 text-right text-sm font-bold text-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#181B24] p-6">
            <h3 className="font-display text-lg font-bold text-white mb-4">Cinema Branches &amp; Theaters</h3>
            <div className="space-y-4">
              {branches.map((b) => (
                <div key={b.id} className="rounded-xl bg-[#11131A] p-4">
                  <p className="font-bold text-white">{b.name}</p>
                  <p className="text-xs text-zinc-400">{b.address}</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {b.theaters.map((t) => (
                      <span key={t.id} className="rounded-lg border border-white/10 bg-[#181B24] px-2.5 py-1 text-xs text-zinc-200">
                        {t.name} ({t.total_rows}×{t.seats_per_row} seats)
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
