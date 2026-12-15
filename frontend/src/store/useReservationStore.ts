import { create } from 'zustand';
import { Seat, Showtime, User } from '../types';

export type ViewMode = '3d' | '2d';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ReservationState {
  // Auth
  user: User | null;
  token: string | null;
  setAuth: (user: User | null, token: string | null) => void;
  logout: () => void;

  // Active Booking Flow
  selectedShowtime: Showtime | null;
  selectedSeats: Seat[];
  viewMode: ViewMode;
  previewSeat: Seat | null; // Seat currently being inspected in "VIEW FROM THIS SEAT" mode
  cameraResetTrigger: number;

  setSelectedShowtime: (showtime: Showtime | null) => void;
  toggleSeat: (seat: Seat) => void;
  selectSeatExplicit: (seat: Seat) => void;
  removeSeat: (seatId: number) => void;
  clearSeats: () => void;
  setViewMode: (mode: ViewMode) => void;
  setPreviewSeat: (seat: Seat | null) => void;
  triggerCameraReset: () => void;

  // Toasts
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], text: string) => void;
  removeToast: (id: string) => void;

  // Notify me list for Coming Soon movies
  notifiedMovieIds: number[];
  toggleNotifyMovie: (movieId: number) => void;
}

const storedToken = typeof window !== 'undefined' ? localStorage.getItem('cinematic_token') : null;
const storedUserRaw = typeof window !== 'undefined' ? localStorage.getItem('cinematic_user') : null;
const storedUser: User | null = storedUserRaw ? JSON.parse(storedUserRaw) : null;

export const useReservationStore = create<ReservationState>((set, get) => ({
  user: storedUser,
  token: storedToken,
  setAuth: (user, token) => {
    if (token && user) {
      localStorage.setItem('cinematic_token', token);
      localStorage.setItem('cinematic_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('cinematic_token');
      localStorage.removeItem('cinematic_user');
    }
    set({ user, token });
  },
  logout: () => {
    localStorage.removeItem('cinematic_token');
    localStorage.removeItem('cinematic_user');
    set({ user: null, token: null });
  },

  selectedShowtime: null,
  selectedSeats: [],
  viewMode: '3d',
  previewSeat: null,
  cameraResetTrigger: 0,

  setSelectedShowtime: (showtime) => {
    const prev = get().selectedShowtime;
    if (prev?.id !== showtime?.id) {
      set({ selectedShowtime: showtime, selectedSeats: [], previewSeat: null });
    } else {
      set({ selectedShowtime: showtime });
    }
  },

  toggleSeat: (seat) => {
    if (seat.status !== 'available') {
      get().addToast('error', `Seat ${seat.seat_code} is unavailable.`);
      return;
    }
    const current = get().selectedSeats;
    const exists = current.some((s) => s.id === seat.id);
    if (exists) {
      set({ selectedSeats: current.filter((s) => s.id !== seat.id) });
    } else {
      if (current.length >= 10) {
        get().addToast('error', 'Maximum 10 seats per reservation.');
        return;
      }
      set({ selectedSeats: [...current, seat] });
    }
  },

  selectSeatExplicit: (seat) => {
    if (seat.status !== 'available') return;
    const current = get().selectedSeats;
    if (!current.some((s) => s.id === seat.id)) {
      if (current.length >= 10) {
        get().addToast('error', 'Maximum 10 seats per reservation.');
        return;
      }
      set({ selectedSeats: [...current, seat] });
    }
  },

  removeSeat: (seatId) => {
    set({ selectedSeats: get().selectedSeats.filter((s) => s.id !== seatId) });
  },

  clearSeats: () => set({ selectedSeats: [], previewSeat: null }),

  setViewMode: (mode) => set({ viewMode: mode }),

  setPreviewSeat: (seat) => set({ previewSeat: seat }),

  triggerCameraReset: () => set({ previewSeat: null, cameraResetTrigger: get().cameraResetTrigger + 1 }),

  toasts: [],
  addToast: (type, text) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts, { id, type, text }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3500);
  },
  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  notifiedMovieIds: [],
  toggleNotifyMovie: (movieId) => {
    const current = get().notifiedMovieIds;
    if (current.includes(movieId)) {
      set({ notifiedMovieIds: current.filter((id) => id !== movieId) });
      get().addToast('info', 'Release reminder removed.');
    } else {
      set({ notifiedMovieIds: [...current, movieId] });
      get().addToast('success', 'We will notify you when tickets go on sale!');
    }
  },
}));
