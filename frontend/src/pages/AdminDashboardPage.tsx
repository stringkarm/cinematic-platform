import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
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
  Pencil,
  Upload,
  Users,
  Shield,
  UserCog,
  X,
  Check,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import {
  CinemaBranch,
  Movie,
  Reservation,
  SeatCategory,
  Showtime,
  StaffPermission,
  User,
} from '../types';
import { useReservationStore } from '../store/useReservationStore';
import { Reveal, TiltCard } from '../components/MotionFX';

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

type AdminTabId = 'analytics' | 'movies' | 'showtimes' | 'reservations' | 'cinemas' | 'team';

const PERMISSION_OPTIONS: Array<{
  key: StaffPermission;
  label: string;
  desc: string;
}> = [
  { key: 'analytics', label: 'Overview & Analytics', desc: 'Revenue, attendance & top schedules' },
  { key: 'movies', label: 'Movies, Pictures & Pricing', desc: 'Add, edit & remove films and prices' },
  { key: 'showtimes', label: 'Showtime Scheduling', desc: 'Create & remove theater schedules' },
  { key: 'reservations', label: 'Tickets & QR Gate', desc: 'Verify tickets & manage bookings' },
  { key: 'cinemas', label: 'Pricing & Venues', desc: 'Adjust seat tier pricing & halls' },
];

const DEFAULT_POSTER =
  'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=85';
const DEFAULT_BACKDROP =
  'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=85';
const DEFAULT_TRAILER = 'https://www.youtube.com/embed/ScMzIvxBSi4';

function compressImageFile(file: File, maxW: number, maxH: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function normalizeYoutubeEmbed(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return DEFAULT_TRAILER;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : trimmed;
    }
    if (u.hostname.includes('youtube.com') && u.pathname === '/watch') {
      const v = u.searchParams.get('v');
      return v ? `https://www.youtube.com/embed/${v}` : trimmed;
    }
  } catch {
    // non-URL string, return trimmed as-is
  }
  return trimmed;
}

function emptyMovieForm() {
  return {
    title: '',
    genre: 'Sci-Fi / Action',
    duration_minutes: 125,
    age_rating: 'PG-13',
    rating: 8.5,
    ticket_price: 250,
    release_date: new Date().toISOString().split('T')[0],
    status: 'now_showing' as Movie['status'],
    is_featured: false,
    director: '',
    cast_list: '',
    synopsis: '',
    poster_url: DEFAULT_POSTER,
    backdrop_url: DEFAULT_BACKDROP,
    trailer_url: DEFAULT_TRAILER,
  };
}

function emptyMemberForm() {
  return {
    fullName: '',
    email: '',
    password: '',
    contactNumber: '+63 ',
    role: 'staff' as 'admin' | 'staff',
    jobTitle: 'Box Office & Schedule Staff',
    permissions: ['analytics', 'showtimes', 'reservations'] as StaffPermission[],
    isActive: true,
  };
}

export const AdminDashboardPage: React.FC = () => {
  const { user, token, setAuth, addToast } = useReservationStore();
  const queryClient = useQueryClient();

  const isAuthorized = user?.role === 'admin' || user?.role === 'staff';
  const hasPerm = (perm: StaffPermission) =>
    user?.role === 'admin' || (user?.permissions ?? []).includes(perm);

  const visibleTabs = useMemo(() => {
    const all: Array<{ id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }>; allowed: boolean }> = [
      { id: 'analytics', label: 'Overview', icon: BarChart3, allowed: hasPerm('analytics') },
      { id: 'movies', label: 'Movies', icon: Film, allowed: hasPerm('movies') },
      { id: 'showtimes', label: 'Showtimes', icon: CalendarPlus, allowed: hasPerm('showtimes') },
      { id: 'reservations', label: 'Tickets', icon: TicketCheck, allowed: hasPerm('reservations') },
      { id: 'cinemas', label: 'Pricing & Venues', icon: Building2, allowed: hasPerm('cinemas') },
      { id: 'team', label: 'Team & Staff', icon: Users, allowed: user?.role === 'admin' },
    ];
    return all.filter((t) => t.allowed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const [activeTab, setActiveTab] = useState<AdminTabId>('analytics');

  useEffect(() => {
    if (visibleTabs.length > 0 && !visibleTabs.some((t) => t.id === activeTab)) {
      setActiveTab(visibleTabs[0].id);
    }
  }, [visibleTabs, activeTab]);

  // Filters & search state
  const [movieSearch, setMovieSearch] = useState('');
  const [movieStatusFilter, setMovieStatusFilter] = useState<'all' | Movie['status']>('all');
  const [showtimeMovieFilter, setShowtimeMovieFilter] = useState<number | 'all'>('all');
  const [resSearch, setResSearch] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [verifiedRes, setVerifiedRes] = useState<Reservation | null>(null);
  const [teamSearch, setTeamSearch] = useState('');

  // Movie modal state (add + edit)
  const [movieModalOpen, setMovieModalOpen] = useState(false);
  const [editingMovieId, setEditingMovieId] = useState<number | null>(null);
  const [movieForm, setMovieForm] = useState(emptyMovieForm);
  const [savingMovie, setSavingMovie] = useState(false);

  // Team modal state (add + edit)
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [memberForm, setMemberForm] = useState(emptyMemberForm);
  const [savingMember, setSavingMember] = useState(false);

  // Showtime form
  const [newShowtime, setNewShowtime] = useState({
    movie_id: 1,
    theater_id: 1,
    screening_date: new Date().toISOString().split('T')[0],
    start_time: '14:30',
    end_time: '17:00',
    format: 'IMAX' as '2D' | '3D' | 'IMAX' | '4DX',
  });

  // Category pricing drafts
  const [priceDrafts, setPriceDrafts] = useState<Record<number, number>>({});

  // Queries
  const { data: analytics } = useQuery<AnalyticsData>({
    queryKey: ['admin-analytics'],
    queryFn: () => apiFetch('/admin/analytics'),
    enabled: Boolean(isAuthorized && hasPerm('analytics')),
  });

  const { data: movies = [] } = useQuery<Movie[]>({
    queryKey: ['movies'],
    queryFn: () => apiFetch('/movies'),
  });

  const { data: showtimes = [] } = useQuery<Showtime[]>({
    queryKey: ['showtimes-all'],
    queryFn: () => apiFetch('/showtimes'),
    enabled: Boolean(isAuthorized && hasPerm('showtimes')),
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
    enabled: Boolean(isAuthorized && hasPerm('reservations')),
  });

  const { data: teamMembers = [] } = useQuery<User[]>({
    queryKey: ['admin-team'],
    queryFn: () => apiFetch('/admin/team'),
    enabled: user?.role === 'admin',
  });

  useEffect(() => {
    if (seatCategories.length > 0) {
      setPriceDrafts((prev) => {
        const next = { ...prev };
        for (const c of seatCategories) {
          if (next[c.id] === undefined) next[c.id] = c.price;
        }
        return next;
      });
    }
  }, [seatCategories]);

  useEffect(() => {
    if (movies.length > 0 && !movies.some((m) => m.id === newShowtime.movie_id)) {
      setNewShowtime((s) => ({ ...s, movie_id: movies[0].id }));
    }
  }, [movies, newShowtime.movie_id]);

  const filteredMovies = useMemo(() => {
    const q = movieSearch.trim().toLowerCase();
    return movies.filter((m) => {
      const matchStatus = movieStatusFilter === 'all' || m.status === movieStatusFilter;
      const matchSearch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.genre.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [movies, movieSearch, movieStatusFilter]);

  const filteredShowtimes = useMemo(() => {
    return showtimes.filter((st) => showtimeMovieFilter === 'all' || st.movie_id === showtimeMovieFilter);
  }, [showtimes, showtimeMovieFilter]);

  const filteredTeam = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    return teamMembers.filter(
      (m) =>
        !q ||
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.jobTitle || '').toLowerCase().includes(q)
    );
  }, [teamMembers, teamSearch]);

  const adminCount = teamMembers.filter((m) => m.role === 'admin').length;
  const staffCount = teamMembers.filter((m) => m.role === 'staff').length;

  const allTheaters = branches.flatMap((b) =>
    b.theaters.map((t) => ({ ...t, branchName: b.name }))
  );

  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <Reveal>
          <div className="glass-panel rounded-[2rem] p-10">
            <Shield className="mx-auto h-10 w-10 text-[#D6A84F]" />
            <h2 className="mt-4 font-display text-2xl font-bold text-white">Staff Access Required</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Please sign in with an Administrator or Staff account to access the management workspace.
            </p>
          </div>
        </Reveal>
      </div>
    );
  }

  // Movie handlers
  const openAddMovie = () => {
    setEditingMovieId(null);
    setMovieForm(emptyMovieForm());
    setMovieModalOpen(true);
  };

  const openEditMovie = (m: Movie) => {
    setEditingMovieId(m.id);
    setMovieForm({
      title: m.title,
      genre: m.genre,
      duration_minutes: Number(m.duration_minutes),
      age_rating: m.age_rating,
      rating: Number(m.rating),
      ticket_price: Number(m.ticket_price ?? 250),
      release_date: m.release_date,
      status: m.status,
      is_featured: Boolean(m.is_featured),
      director: m.director,
      cast_list: m.cast_list,
      synopsis: m.synopsis,
      poster_url: m.poster_url || DEFAULT_POSTER,
      backdrop_url: m.backdrop_url || DEFAULT_BACKDROP,
      trailer_url: m.trailer_url || DEFAULT_TRAILER,
    });
    setMovieModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'poster_url' | 'backdrop_url') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl =
        target === 'poster_url'
          ? await compressImageFile(file, 640, 960)
          : await compressImageFile(file, 1280, 720);
      setMovieForm((prev) => ({ ...prev, [target]: dataUrl }));
      addToast('success', `${target === 'poster_url' ? 'Poster' : 'Backdrop'} picture loaded.`);
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Could not load image');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMovie(true);
    try {
      const payload = {
        ...movieForm,
        duration_minutes: Number(movieForm.duration_minutes),
        rating: Number(movieForm.rating),
        ticket_price: Number(movieForm.ticket_price),
        trailer_url: normalizeYoutubeEmbed(movieForm.trailer_url),
      };

      if (editingMovieId) {
        await apiFetch(`/admin/movies/${editingMovieId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        addToast('success', `Updated "${payload.title}"`);
      } else {
        await apiFetch('/admin/movies', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        addToast('success', `Published "${payload.title}"`);
      }

      queryClient.invalidateQueries({ queryKey: ['movies'] });
      queryClient.invalidateQueries({ queryKey: ['showtimes-all'] });
      setMovieModalOpen(false);
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to save movie');
    } finally {
      setSavingMovie(false);
    }
  };

  const handleDeleteMovie = async (movie: Movie) => {
    try {
      await apiFetch(`/admin/movies/${movie.id}`, { method: 'DELETE' });
      addToast('info', `Removed "${movie.title}".`);
      queryClient.invalidateQueries({ queryKey: ['movies'] });
      queryClient.invalidateQueries({ queryKey: ['showtimes-all'] });
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete movie');
    }
  };

  // Showtime handlers
  const handleCreateShowtime = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/showtimes', {
        method: 'POST',
        body: JSON.stringify(newShowtime),
      });
      addToast('success', 'Showtime scheduled successfully.');
      queryClient.invalidateQueries({ queryKey: ['showtimes-all'] });
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to schedule showtime');
    }
  };

  const handleDeleteShowtime = async (id: number) => {
    try {
      await apiFetch(`/admin/showtimes/${id}`, { method: 'DELETE' });
      addToast('info', 'Showtime removed.');
      queryClient.invalidateQueries({ queryKey: ['showtimes-all'] });
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to remove showtime');
    }
  };

  // Ticket handlers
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
      addToast('success', 'Seat tier price updated.');
      queryClient.invalidateQueries({ queryKey: ['seat-categories'] });
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update price');
    }
  };

  // Team (Admin / Staff) handlers
  const openAddMember = () => {
    setEditingMemberId(null);
    setMemberForm(emptyMemberForm());
    setMemberModalOpen(true);
  };

  const openEditMember = (m: User) => {
    setEditingMemberId(m.id);
    setMemberForm({
      fullName: m.fullName,
      email: m.email,
      password: '',
      contactNumber: m.contactNumber || '',
      role: m.role === 'admin' ? 'admin' : 'staff',
      jobTitle: m.jobTitle || (m.role === 'admin' ? 'Administrator' : 'Cinema Staff'),
      permissions: m.permissions ? [...m.permissions] : [],
      isActive: m.isActive !== false,
    });
    setMemberModalOpen(true);
  };

  const toggleStaffPermission = (perm: StaffPermission) => {
    setMemberForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(perm)
        ? prev.permissions.filter((p) => p !== perm)
        : [...prev.permissions, perm],
    }));
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMember(true);
    try {
      if (editingMemberId) {
        const updated = await apiFetch<User>(`/admin/team/${editingMemberId}`, {
          method: 'PUT',
          body: JSON.stringify({
            fullName: memberForm.fullName,
            email: memberForm.email,
            contactNumber: memberForm.contactNumber,
            role: memberForm.role,
            jobTitle: memberForm.jobTitle,
            permissions: memberForm.permissions,
            isActive: memberForm.isActive,
            ...(memberForm.password.trim() ? { password: memberForm.password.trim() } : {}),
          }),
        });
        if (updated.id === user?.id && token) {
          setAuth(updated, token);
        }
        addToast('success', `Updated ${updated.fullName}`);
      } else {
        const created = await apiFetch<User>('/admin/team', {
          method: 'POST',
          body: JSON.stringify(memberForm),
        });
        addToast('success', `Added ${created.fullName} (${created.role})`);
      }
      queryClient.invalidateQueries({ queryKey: ['admin-team'] });
      setMemberModalOpen(false);
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to save team member');
    } finally {
      setSavingMember(false);
    }
  };

  const handleDeleteMember = async (m: User) => {
    try {
      await apiFetch(`/admin/team/${m.id}`, { method: 'DELETE' });
      addToast('info', `Removed ${m.fullName}`);
      queryClient.invalidateQueries({ queryKey: ['admin-team'] });
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to remove member');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Minimal Header */}
      <Reveal>
        <div className="glass-panel mb-6 flex flex-col gap-4 rounded-[2rem] p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative z-10 flex items-center gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ring-white/15 ${
                user?.role === 'admin'
                  ? 'bg-[#D6A84F]/15 text-[#D6A84F]'
                  : 'bg-sky-500/15 text-sky-300'
              }`}
            >
              {user?.role === 'admin' ? <Shield className="h-5 w-5" /> : <UserCog className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-white">Administration</h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    user?.role === 'admin'
                      ? 'bg-[#D6A84F]/20 text-[#D6A84F]'
                      : 'bg-sky-500/20 text-sky-300'
                  }`}
                >
                  {user?.role === 'admin' ? 'Administrator' : 'Staff'}
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                {user?.fullName}
                {user?.jobTitle ? ` · ${user.jobTitle}` : ''}
              </p>
            </div>
          </div>

          {/* Minimal Segmented Tabs */}
          <div className="glass-pill relative z-10 flex flex-wrap gap-1 rounded-full p-1">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active ? 'text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-active-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] shadow-md shadow-[#E50914]/35"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Reveal>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {/* OVERVIEW / ANALYTICS */}
        {activeTab === 'analytics' && hasPerm('analytics') && analytics && (
          <motion.div
            key="tab-analytics"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <TiltCard delay={0} max={4} className="glass-card rounded-[1.75rem] p-5">
                <p className="relative z-10 text-xs text-zinc-400">Revenue</p>
                <p className="relative z-10 mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#D6A84F]">
                  ₱{analytics.totalRevenue.toLocaleString()}
                </p>
              </TiltCard>
              <TiltCard delay={0.04} max={4} className="glass-card rounded-[1.75rem] p-5">
                <p className="relative z-10 text-xs text-zinc-400">Reservations</p>
                <p className="relative z-10 mt-1.5 font-display text-2xl sm:text-3xl font-bold text-white">
                  {analytics.totalReservations}
                </p>
              </TiltCard>
              <TiltCard delay={0.08} max={4} className="glass-card rounded-[1.75rem] p-5">
                <p className="relative z-10 text-xs text-zinc-400">Occupied Seats</p>
                <p className="relative z-10 mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#FF4048]">
                  {analytics.occupiedSeats}
                </p>
              </TiltCard>
              <TiltCard delay={0.12} max={4} className="glass-card rounded-[1.75rem] p-5">
                <p className="relative z-10 text-xs text-zinc-400">Available Seats</p>
                <p className="relative z-10 mt-1.5 font-display text-2xl sm:text-3xl font-bold text-emerald-400">
                  {analytics.availableSeats.toLocaleString()}
                </p>
              </TiltCard>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="glass-panel rounded-[2rem] p-6">
                <h3 className="font-display text-base font-bold text-white mb-4">Top Movies</h3>
                <div className="space-y-2.5">
                  {analytics.popularMovies.map((m) => (
                    <div key={m.id} className="glass-pill flex items-center justify-between rounded-2xl px-4 py-3 text-xs">
                      <span className="font-semibold text-white">{m.title}</span>
                      <span className="text-zinc-300">
                        {m.bookings} bookings · <strong className="text-[#D6A84F]">₱{Number(m.revenue).toLocaleString()}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-panel rounded-[2rem] p-6">
                <h3 className="font-display text-base font-bold text-white mb-4">Top Schedules</h3>
                <div className="space-y-2.5">
                  {analytics.popularSchedules.map((s) => (
                    <div key={s.id} className="glass-pill flex items-center justify-between rounded-2xl px-4 py-3 text-xs">
                      <div>
                        <p className="font-semibold text-white">{s.movie_title}</p>
                        <p className="text-zinc-400">
                          {s.branch_name} · {s.screening_date} {s.start_time} ({s.format})
                        </p>
                      </div>
                      <span className="rounded-full bg-[#E50914]/20 px-2.5 py-1 font-bold text-[#FF4048]">
                        {s.bookings}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* MOVIES (Minimal list + Add/Edit modal with pictures & price) */}
        {activeTab === 'movies' && hasPerm('movies') && (
          <motion.div
            key="tab-movies"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            {/* Minimal Toolbar */}
            <div className="glass-panel flex flex-col gap-3 rounded-[2rem] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative z-10 flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1 max-w-xs">
                  <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    value={movieSearch}
                    onChange={(e) => setMovieSearch(e.target.value)}
                    placeholder="Search title, genre, director..."
                    className="glass-input w-full rounded-full py-2 pl-10 pr-4 text-xs text-white placeholder-zinc-500"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {(['all', 'now_showing', 'coming_soon', 'archived'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => setMovieStatusFilter(st)}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-semibold capitalize transition cursor-pointer ${
                        movieStatusFilter === st
                          ? 'bg-white/15 text-white ring-1 ring-white/25'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={openAddMovie}
                className="btn-glow relative z-10 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#E50914]/35 ring-1 ring-white/20 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Movie
              </motion.button>
            </div>

            {/* Minimal Movie Rows */}
            <div className="space-y-2.5">
              {filteredMovies.length === 0 ? (
                <div className="glass-panel rounded-[2rem] p-10 text-center text-xs text-zinc-400">
                  No movies found. Click "Add Movie" to publish one.
                </div>
              ) : (
                filteredMovies.map((m) => (
                  <div
                    key={m.id}
                    className="glass-card flex flex-col gap-3 rounded-[1.75rem] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="relative z-10 flex items-center gap-4 min-w-0">
                      <img
                        src={m.poster_url}
                        alt={m.title}
                        className="h-16 w-12 shrink-0 rounded-xl object-cover border border-white/15 bg-zinc-900"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-display text-base font-bold text-white">{m.title}</h3>
                          {Boolean(m.is_featured) && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#D6A84F]/20 px-2 py-0.5 text-[10px] font-bold text-[#D6A84F]">
                              <Sparkles className="h-2.5 w-2.5" /> Featured
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-400 truncate">
                          {m.genre} · {m.duration_minutes}m · {m.age_rating} · Dir. {m.director}
                        </p>
                      </div>
                    </div>

                    <div className="relative z-10 flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      <span className="glass-pill rounded-full px-3 py-1 text-xs font-bold text-[#D6A84F]">
                        ₱{Number(m.ticket_price ?? 250).toLocaleString()}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                          m.status === 'now_showing'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : m.status === 'coming_soon'
                              ? 'bg-sky-500/15 text-sky-300'
                              : 'bg-zinc-500/20 text-zinc-400'
                        }`}
                      >
                        {m.status.replace('_', ' ')}
                      </span>
                      <motion.button
                        whileHover={{ scale: 1.06 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => openEditMovie(m)}
                        className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
                        title="Edit Movie, Pictures & Price"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#D6A84F]" />
                        Edit
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleDeleteMovie(m)}
                        className="glass-pill rounded-full p-2 text-zinc-400 hover:bg-red-500/20 hover:text-red-400 cursor-pointer"
                        title="Delete Movie"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </motion.button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}

        {/* SHOWTIMES */}
        {activeTab === 'showtimes' && hasPerm('showtimes') && (
          <motion.div
            key="tab-showtimes"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <form onSubmit={handleCreateShowtime} className="glass-panel lg:col-span-5 h-fit space-y-4 rounded-[2rem] p-6">
              <div className="relative z-10">
                <h3 className="font-display text-base font-bold text-white">Schedule Screening</h3>
                <p className="text-xs text-zinc-400 mt-0.5">Overlap protection checks theater &amp; date automatically.</p>
              </div>
              <div className="relative z-10 space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Movie</label>
                  <select
                    value={newShowtime.movie_id}
                    onChange={(e) => setNewShowtime({ ...newShowtime, movie_id: Number(e.target.value) })}
                    className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                  >
                    {movies.map((m) => (
                      <option key={m.id} value={m.id} className="bg-[#11131A]">
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Cinema &amp; Theater</label>
                  <select
                    value={newShowtime.theater_id}
                    onChange={(e) => setNewShowtime({ ...newShowtime, theater_id: Number(e.target.value) })}
                    className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                  >
                    {allTheaters.map((t) => (
                      <option key={t.id} value={t.id} className="bg-[#11131A]">
                        {t.branchName} · {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Date</label>
                    <input
                      type="date"
                      value={newShowtime.screening_date}
                      onChange={(e) => setNewShowtime({ ...newShowtime, screening_date: e.target.value })}
                      className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Format</label>
                    <select
                      value={newShowtime.format}
                      onChange={(e) =>
                        setNewShowtime({ ...newShowtime, format: e.target.value as '2D' | '3D' | 'IMAX' | '4DX' })
                      }
                      className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                    >
                      <option value="2D" className="bg-[#11131A]">2D</option>
                      <option value="3D" className="bg-[#11131A]">3D</option>
                      <option value="IMAX" className="bg-[#11131A]">IMAX</option>
                      <option value="4DX" className="bg-[#11131A]">4DX</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Start Time</label>
                    <input
                      type="time"
                      value={newShowtime.start_time}
                      onChange={(e) => setNewShowtime({ ...newShowtime, start_time: e.target.value })}
                      className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 mb-1">End Time</label>
                    <input
                      type="time"
                      value={newShowtime.end_time}
                      onChange={(e) => setNewShowtime({ ...newShowtime, end_time: e.target.value })}
                      className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                type="submit"
                className="btn-glow relative z-10 w-full rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] py-3 text-xs font-bold text-white shadow-lg shadow-[#E50914]/35 ring-1 ring-white/20 cursor-pointer"
              >
                Add Showtime
              </motion.button>
            </form>

            <div className="glass-panel lg:col-span-7 rounded-[2rem] p-6 space-y-4">
              <div className="relative z-10 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="font-display text-base font-bold text-white">
                  Scheduled Screenings ({filteredShowtimes.length})
                </h3>
                <select
                  value={showtimeMovieFilter}
                  onChange={(e) =>
                    setShowtimeMovieFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  className="glass-input rounded-full px-3.5 py-1.5 text-xs text-white"
                >
                  <option value="all" className="bg-[#11131A]">All Movies</option>
                  {movies.map((m) => (
                    <option key={m.id} value={m.id} className="bg-[#11131A]">
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative z-10 max-h-[460px] space-y-2 overflow-y-auto pr-1">
                {filteredShowtimes.slice(0, 40).map((st) => (
                  <div
                    key={st.id}
                    className="glass-pill flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">
                        {st.movie_title || `Movie #${st.movie_id}`}
                      </p>
                      <p className="truncate text-[11px] text-zinc-400">
                        {st.branch_name} · T{st.theater_number} ({st.format}) · {st.screening_date} {st.start_time}–{st.end_time}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteShowtime(st.id)}
                      className="rounded-full p-1.5 text-zinc-400 hover:bg-red-500/20 hover:text-red-400 cursor-pointer"
                      title="Remove Showtime"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* TICKETS & QR GATE */}
        {activeTab === 'reservations' && hasPerm('reservations') && (
          <motion.div
            key="tab-reservations"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <form
                onSubmit={handleVerifyQr}
                className="glass-panel lg:col-span-7 flex flex-col sm:flex-row gap-2.5 rounded-[2rem] p-4"
              >
                <div className="relative z-10 flex-1">
                  <QrCode className="absolute left-3.5 top-2.5 h-4 w-4 text-[#D6A84F]" />
                  <input
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                    placeholder="Scan QR payload or code (e.g. CIN-849201)"
                    className="glass-input w-full rounded-full py-2 pl-10 pr-4 text-xs text-white"
                  />
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  className="btn-glow relative z-10 rounded-full bg-[#D6A84F] px-5 py-2 text-xs font-bold text-black hover:bg-[#e7be6a] cursor-pointer"
                >
                  Verify Ticket
                </motion.button>
              </form>

              <div className="glass-panel lg:col-span-5 flex items-center rounded-[2rem] p-4">
                <div className="relative z-10 w-full">
                  <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    value={resSearch}
                    onChange={(e) => setResSearch(e.target.value)}
                    placeholder="Search customer, email or ref..."
                    className="glass-input w-full rounded-full py-2 pl-10 pr-4 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {verifiedRes && (
              <div className="rounded-[1.75rem] border border-emerald-500/40 bg-emerald-500/15 p-4 text-xs backdrop-blur-xl">
                <p className="font-bold text-emerald-300">
                  VALID TICKET: {verifiedRes.reference_code} · {verifiedRes.customer_name}
                </p>
                <p className="text-zinc-200 mt-0.5">
                  {verifiedRes.movie_title} · {verifiedRes.branch_name} ({verifiedRes.screening_date} {verifiedRes.start_time}) · Seats:{' '}
                  {verifiedRes.seats.map((s) => s.seat_code).join(', ')}
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              {adminReservations.map((r) => (
                <div
                  key={r.id}
                  className="glass-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[1.75rem] px-5 py-4 text-xs"
                >
                  <div className="relative z-10">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#FF4048]">{r.reference_code}</span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-200">
                        {r.status}
                      </span>
                    </div>
                    <p className="font-semibold text-white mt-1">
                      {r.customer_name} <span className="text-zinc-400 font-normal">({r.customer_email})</span>
                    </p>
                    <p className="text-zinc-400 mt-0.5">
                      {r.movie_title} · {r.branch_name} · {r.screening_date} {r.start_time} · Seats:{' '}
                      {r.seats.map((s) => s.seat_code).join(', ')}
                    </p>
                  </div>
                  <div className="relative z-10 flex items-center gap-3">
                    <span className="font-display text-sm font-bold text-white">
                      ₱{Number(r.total_amount).toLocaleString()}
                    </span>
                    {r.status === 'confirmed' && (
                      <button
                        onClick={async () => {
                          await apiFetch(`/reservations/${r.id}/cancel`, { method: 'PATCH' });
                          addToast('info', `Cancelled ${r.reference_code}`);
                          queryClient.invalidateQueries({ queryKey: ['admin-reservations'] });
                        }}
                        className="flex items-center gap-1 rounded-full border border-red-500/35 bg-red-500/15 px-3 py-1.5 text-[11px] font-semibold text-red-300 hover:bg-red-500/25 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* PRICING & VENUES */}
        {activeTab === 'cinemas' && hasPerm('cinemas') && (
          <motion.div
            key="tab-cinemas"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <div className="glass-panel rounded-[2rem] p-6">
              <div className="relative z-10 mb-4">
                <h3 className="font-display text-base font-bold text-white">Seat Tier Pricing</h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Each movie&apos;s ticket price sets the Standard base; higher tiers add their tier difference.
                </p>
              </div>
              <div className="relative z-10 space-y-3">
                {seatCategories.map((cat) => {
                  const draft = priceDrafts[cat.id] ?? cat.price;
                  const dirty = draft !== cat.price;
                  return (
                    <div key={cat.id} className="glass-pill flex items-center justify-between gap-3 rounded-2xl p-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ backgroundColor: cat.color_hex }} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white">{cat.name}</p>
                          <p className="truncate text-[11px] text-zinc-400">{cat.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-zinc-400">₱</span>
                        <input
                          type="number"
                          min={0}
                          value={draft}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({ ...prev, [cat.id]: Number(e.target.value) }))
                          }
                          className="glass-input w-20 rounded-full px-3 py-1 text-right text-xs font-bold text-white"
                        />
                        <button
                          disabled={!dirty}
                          onClick={() => handleUpdateCategoryPrice(cat.id, draft)}
                          className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                            dirty
                              ? 'bg-[#E50914] text-white cursor-pointer'
                              : 'bg-white/5 text-zinc-500 cursor-not-allowed'
                          }`}
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="glass-panel rounded-[2rem] p-6">
              <h3 className="relative z-10 font-display text-base font-bold text-white mb-4">Branches &amp; Halls</h3>
              <div className="relative z-10 space-y-3">
                {branches.map((b) => (
                  <div key={b.id} className="glass-card rounded-2xl p-4">
                    <p className="text-sm font-bold text-white">{b.name}</p>
                    <p className="text-xs text-zinc-400">{b.address}</p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {b.theaters.map((t) => (
                        <span key={t.id} className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] text-zinc-200">
                          {t.name} ({t.total_rows}×{t.seats_per_row})
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* TEAM & STAFF (Multiple Administrators & Editable Staff Administrative Access) */}
        {activeTab === 'team' && user?.role === 'admin' && (
          <motion.div
            key="tab-team"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            {/* Minimal Team Toolbar */}
            <div className="glass-panel flex flex-col gap-3 rounded-[2rem] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative z-10 flex flex-wrap items-center gap-2.5">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    value={teamSearch}
                    onChange={(e) => setTeamSearch(e.target.value)}
                    placeholder="Search admins or staff..."
                    className="glass-input w-full rounded-full py-2 pl-10 pr-4 text-xs text-white placeholder-zinc-500"
                  />
                </div>
                <span className="glass-pill rounded-full px-3 py-1 text-[11px] font-semibold text-[#D6A84F]">
                  {adminCount} {adminCount === 1 ? 'Administrator' : 'Administrators'}
                </span>
                <span className="glass-pill rounded-full px-3 py-1 text-[11px] font-semibold text-sky-300">
                  {staffCount} Staff
                </span>
              </div>

              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={openAddMember}
                className="btn-glow relative z-10 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#E50914]/35 ring-1 ring-white/20 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Admin / Staff
              </motion.button>
            </div>

            {/* Minimal Team Rows */}
            <div className="space-y-2.5">
              {filteredTeam.map((m) => {
                const isSelf = m.id === user?.id;
                const isAdminMember = m.role === 'admin';
                const initials = m.fullName
                  .split(' ')
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join('')
                  .toUpperCase();

                return (
                  <div
                    key={m.id}
                    className="glass-card flex flex-col gap-4 rounded-[1.75rem] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="relative z-10 flex items-start gap-3.5 min-w-0">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-sm font-bold ring-1 ring-white/15 ${
                          isAdminMember ? 'bg-[#D6A84F]/20 text-[#D6A84F]' : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {initials || 'U'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-display text-sm font-bold text-white">{m.fullName}</h4>
                          {isSelf && (
                            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-zinc-200">
                              You
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              isAdminMember ? 'bg-[#D6A84F]/20 text-[#D6A84F]' : 'bg-sky-500/20 text-sky-300'
                            }`}
                          >
                            {isAdminMember ? 'Administrator' : 'Staff'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              m.isActive !== false
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-zinc-600/25 text-zinc-400'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                m.isActive !== false ? 'bg-emerald-400' : 'bg-zinc-500'
                              }`}
                            />
                            {m.isActive !== false ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {m.jobTitle || (isAdminMember ? 'Administrator' : 'Cinema Staff')} · {m.email}
                          {m.contactNumber ? ` · ${m.contactNumber}` : ''}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {isAdminMember ? (
                            <span className="glass-pill rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-[#D6A84F]">
                              Full Administrative Access
                            </span>
                          ) : (m.permissions || []).length === 0 ? (
                            <span className="rounded-full bg-red-500/10 px-2.5 py-0.5 text-[10px] text-red-300">
                              No modules assigned
                            </span>
                          ) : (
                            (m.permissions || []).map((perm) => (
                              <span
                                key={perm}
                                className="glass-pill rounded-full px-2.5 py-0.5 text-[10px] font-medium text-zinc-200"
                              >
                                {PERMISSION_OPTIONS.find((o) => o.key === perm)?.label || perm}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10 flex items-center justify-end gap-2 shrink-0">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => openEditMember(m)}
                        className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#D6A84F]" />
                        Edit Access
                      </motion.button>
                      {!isSelf && (
                        <motion.button
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.92 }}
                          onClick={() => handleDeleteMember(m)}
                          className="glass-pill rounded-full p-2 text-zinc-400 hover:bg-red-500/20 hover:text-red-400 cursor-pointer"
                          title="Remove Member"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </motion.button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ORGANIZED ADD / EDIT MOVIE MODAL */}
      <AnimatePresence>
        {movieModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMovieModalOpen(false)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md overflow-y-auto"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 18 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveMovie}
              className="glass-panel relative my-8 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[2rem] p-6 sm:p-8 space-y-6"
            >
              <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E50914]">
                    {editingMovieId ? 'Edit Film' : 'New Film'}
                  </p>
                  <h2 className="font-display text-xl font-bold text-white">
                    {editingMovieId ? `Editing "${movieForm.title || 'Movie'}"` : 'Publish Movie & Pricing'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setMovieModalOpen(false)}
                  className="glass-pill rounded-full p-2 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Section 1: Essentials & Ticket Price */}
              <div className="relative z-10 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  1 · Essentials &amp; Ticket Price
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Movie Title</label>
                    <input
                      required
                      value={movieForm.title}
                      onChange={(e) => setMovieForm({ ...movieForm, title: e.target.value })}
                      placeholder="e.g. Eclipse of Solaris"
                      className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Ticket Price (₱)</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={movieForm.ticket_price}
                      onChange={(e) => setMovieForm({ ...movieForm, ticket_price: Number(e.target.value) })}
                      className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#D6A84F]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Status</label>
                    <select
                      value={movieForm.status}
                      onChange={(e) => setMovieForm({ ...movieForm, status: e.target.value as Movie['status'] })}
                      className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                    >
                      <option value="now_showing" className="bg-[#11131A]">Now Showing</option>
                      <option value="coming_soon" className="bg-[#11131A]">Coming Soon</option>
                      <option value="archived" className="bg-[#11131A]">Archived</option>
                    </select>
                  </div>
                </div>

                <label className="glass-pill inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-semibold text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={movieForm.is_featured}
                    onChange={(e) => setMovieForm({ ...movieForm, is_featured: e.target.checked })}
                    className="accent-[#E50914] h-3.5 w-3.5"
                  />
                  Set as Featured Hero Movie
                </label>
              </div>

              {/* Section 2: Pictures & Media */}
              <div className="relative z-10 space-y-3 border-t border-white/10 pt-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  2 · Pictures &amp; Media
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Poster Picture */}
                  <div className="glass-card rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <ImageIcon className="h-3.5 w-3.5 text-[#E50914]" /> Poster Picture
                      </span>
                      <label className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-zinc-200 hover:text-white cursor-pointer">
                        <Upload className="h-3 w-3" />
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleImageUpload(e, 'poster_url')}
                        />
                      </label>
                    </div>
                    <div className="flex gap-3 items-center">
                      <img
                        src={movieForm.poster_url || DEFAULT_POSTER}
                        alt="Poster preview"
                        className="h-20 w-14 shrink-0 rounded-xl object-cover border border-white/15 bg-zinc-900"
                      />
                      <input
                        required
                        value={movieForm.poster_url}
                        onChange={(e) => setMovieForm({ ...movieForm, poster_url: e.target.value })}
                        placeholder="Paste poster image URL..."
                        className="glass-input w-full rounded-xl px-3 py-2 text-[11px] text-white"
                      />
                    </div>
                  </div>

                  {/* Backdrop Picture */}
                  <div className="glass-card rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <ImageIcon className="h-3.5 w-3.5 text-[#D6A84F]" /> Backdrop Picture
                      </span>
                      <label className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-zinc-200 hover:text-white cursor-pointer">
                        <Upload className="h-3 w-3" />
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleImageUpload(e, 'backdrop_url')}
                        />
                      </label>
                    </div>
                    <div className="flex gap-3 items-center">
                      <img
                        src={movieForm.backdrop_url || DEFAULT_BACKDROP}
                        alt="Backdrop preview"
                        className="h-20 w-28 shrink-0 rounded-xl object-cover border border-white/15 bg-zinc-900"
                      />
                      <input
                        required
                        value={movieForm.backdrop_url}
                        onChange={(e) => setMovieForm({ ...movieForm, backdrop_url: e.target.value })}
                        placeholder="Paste backdrop image URL..."
                        className="glass-input w-full rounded-xl px-3 py-2 text-[11px] text-white"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Trailer URL (YouTube)</label>
                  <input
                    required
                    value={movieForm.trailer_url}
                    onChange={(e) => setMovieForm({ ...movieForm, trailer_url: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="glass-input w-full rounded-2xl px-3.5 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {/* Section 3: Classification & Schedule */}
              <div className="relative z-10 space-y-3 border-t border-white/10 pt-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  3 · Classification &amp; Schedule
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="col-span-2 sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Genre</label>
                    <input
                      required
                      value={movieForm.genre}
                      onChange={(e) => setMovieForm({ ...movieForm, genre: e.target.value })}
                      className="glass-input w-full rounded-2xl px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Duration (m)</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={movieForm.duration_minutes}
                      onChange={(e) => setMovieForm({ ...movieForm, duration_minutes: Number(e.target.value) })}
                      className="glass-input w-full rounded-2xl px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Age Rating</label>
                    <select
                      value={movieForm.age_rating}
                      onChange={(e) => setMovieForm({ ...movieForm, age_rating: e.target.value })}
                      className="glass-input w-full rounded-2xl px-3.5 py-2 text-xs text-white"
                    >
                      {['G', 'PG', 'PG-13', 'R-13', 'R-16', 'R-18'].map((r) => (
                        <option key={r} value={r} className="bg-[#11131A]">
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Rating (0–10)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={10}
                      required
                      value={movieForm.rating}
                      onChange={(e) => setMovieForm({ ...movieForm, rating: Number(e.target.value) })}
                      className="glass-input w-full rounded-2xl px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="sm:w-1/2">
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Release Date</label>
                  <input
                    type="date"
                    required
                    value={movieForm.release_date}
                    onChange={(e) => setMovieForm({ ...movieForm, release_date: e.target.value })}
                    className="glass-input w-full rounded-2xl px-3.5 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {/* Section 4: Credits & Story */}
              <div className="relative z-10 space-y-3 border-t border-white/10 pt-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  4 · Credits &amp; Story
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Director</label>
                    <input
                      required
                      value={movieForm.director}
                      onChange={(e) => setMovieForm({ ...movieForm, director: e.target.value })}
                      className="glass-input w-full rounded-2xl px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Cast</label>
                    <input
                      required
                      value={movieForm.cast_list}
                      onChange={(e) => setMovieForm({ ...movieForm, cast_list: e.target.value })}
                      placeholder="Comma separated names"
                      className="glass-input w-full rounded-2xl px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Synopsis</label>
                  <textarea
                    required
                    rows={3}
                    value={movieForm.synopsis}
                    onChange={(e) => setMovieForm({ ...movieForm, synopsis: e.target.value })}
                    className="glass-input w-full rounded-2xl px-3.5 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="relative z-10 flex items-center justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setMovieModalOpen(false)}
                  className="glass-pill rounded-full px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  disabled={savingMovie}
                  type="submit"
                  className="btn-glow rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] px-7 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#E50914]/35 ring-1 ring-white/20 disabled:opacity-50 cursor-pointer"
                >
                  {savingMovie ? 'Saving...' : editingMovieId ? 'Save Changes' : 'Publish Movie'}
                </motion.button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ORGANIZED ADD / EDIT ADMINISTRATOR & STAFF MODAL */}
      <AnimatePresence>
        {memberModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMemberModalOpen(false)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md overflow-y-auto"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 18 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveMember}
              className="glass-panel relative my-8 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[2rem] p-6 sm:p-8 space-y-5"
            >
              <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D6A84F]">
                    {editingMemberId ? 'Edit Account' : 'New Team Member'}
                  </p>
                  <h2 className="font-display text-xl font-bold text-white">
                    {editingMemberId ? `Edit ${memberForm.fullName}` : 'Add Administrator or Staff'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setMemberModalOpen(false)}
                  className="glass-pill rounded-full p-2 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Role Segmented Picker */}
              <div className="relative z-10">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
                  Account Role
                </label>
                <div className="glass-pill grid grid-cols-2 rounded-full p-1">
                  {(['admin', 'staff'] as const).map((r) => {
                    const active = memberForm.role === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() =>
                          setMemberForm((prev) => ({
                            ...prev,
                            role: r,
                            jobTitle:
                              prev.jobTitle === 'Administrator' || prev.jobTitle === 'Box Office & Schedule Staff'
                                ? r === 'admin'
                                  ? 'Administrator'
                                  : 'Box Office & Schedule Staff'
                                : prev.jobTitle,
                          }))
                        }
                        className={`relative rounded-full py-2 text-xs font-bold transition-colors cursor-pointer ${
                          active ? (r === 'admin' ? 'text-black' : 'text-white') : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="member-role-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className={`absolute inset-0 rounded-full ${
                              r === 'admin'
                                ? 'bg-[#D6A84F] shadow-md shadow-[#D6A84F]/30'
                                : 'bg-gradient-to-r from-[#E50914] to-[#FF4048] shadow-md shadow-[#E50914]/30'
                            }`}
                          />
                        )}
                        <span className="relative z-10">
                          {r === 'admin' ? 'Administrator (Full)' : 'Staff (Custom Access)'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Identity & Contact */}
              <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Full Name</label>
                  <input
                    required
                    value={memberForm.fullName}
                    onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })}
                    placeholder="e.g. Clara Mendoza"
                    className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Position / Title</label>
                  <input
                    value={memberForm.jobTitle}
                    onChange={(e) => setMemberForm({ ...memberForm, jobTitle: e.target.value })}
                    placeholder="e.g. Branch Manager"
                    className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={memberForm.email}
                    onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                    placeholder="name@cinematic.ph"
                    className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Contact Number</label>
                  <input
                    value={memberForm.contactNumber}
                    onChange={(e) => setMemberForm({ ...memberForm, contactNumber: e.target.value })}
                    placeholder="+63 917 000 0000"
                    className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
              </div>

              {/* Password & Status */}
              <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    {editingMemberId ? 'New Password (optional)' : 'Password (min 6 chars)'}
                  </label>
                  <input
                    type="password"
                    required={!editingMemberId}
                    minLength={editingMemberId ? undefined : 6}
                    value={memberForm.password}
                    onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
                    placeholder={editingMemberId ? 'Leave blank to keep current' : '••••••••'}
                    className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
                <label className="glass-pill flex items-center justify-between rounded-2xl px-4 py-2.5 text-xs font-semibold text-zinc-200 cursor-pointer">
                  <span>Account Active</span>
                  <input
                    type="checkbox"
                    checked={memberForm.isActive}
                    onChange={(e) => setMemberForm({ ...memberForm, isActive: e.target.checked })}
                    className="accent-emerald-400 h-4 w-4"
                  />
                </label>
              </div>

              {/* Administrative Access for Staff */}
              <div className="relative z-10 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Administrative Modules
                  </span>
                  {memberForm.role === 'staff' && (
                    <div className="flex gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setMemberForm((prev) => ({
                            ...prev,
                            permissions: PERMISSION_OPTIONS.map((o) => o.key),
                          }))
                        }
                        className="text-zinc-300 hover:text-white underline cursor-pointer"
                      >
                        Grant All
                      </button>
                      <button
                        type="button"
                        onClick={() => setMemberForm((prev) => ({ ...prev, permissions: [] }))}
                        className="text-zinc-400 hover:text-white underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                {memberForm.role === 'admin' ? (
                  <div className="glass-card rounded-2xl p-4 text-xs text-zinc-300">
                    <span className="font-semibold text-[#D6A84F]">Administrator accounts</span> automatically receive full
                    access to all modules, pricing, and Team &amp; Staff management.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {PERMISSION_OPTIONS.map((opt) => {
                      const enabled = memberForm.permissions.includes(opt.key);
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => toggleStaffPermission(opt.key)}
                          className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition cursor-pointer ${
                            enabled
                              ? 'border-[#E50914]/60 bg-[#E50914]/15 text-white'
                              : 'glass-pill text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                              enabled
                                ? 'border-[#E50914] bg-[#E50914] text-white'
                                : 'border-white/25 bg-transparent'
                            }`}
                          >
                            {enabled && <Check className="h-3 w-3" />}
                          </span>
                          <span>
                            <span className="block text-xs font-bold">{opt.label}</span>
                            <span className="block text-[10px] text-zinc-400">{opt.desc}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="relative z-10 flex items-center justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setMemberModalOpen(false)}
                  className="glass-pill rounded-full px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  disabled={savingMember}
                  type="submit"
                  className="btn-glow rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] px-7 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#E50914]/35 ring-1 ring-white/20 disabled:opacity-50 cursor-pointer"
                >
                  {savingMember ? 'Saving...' : editingMemberId ? 'Save Changes' : 'Create Account'}
                </motion.button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
