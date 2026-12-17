import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, Clock, MapPin, Ticket, Search, XCircle, QrCode } from 'lucide-react';
import { apiFetch } from '../api/client';
import { Reservation } from '../types';
import { useReservationStore } from '../store/useReservationStore';
import { Reveal } from '../components/MotionFX';

export const MyReservationsPage: React.FC = () => {
  const { user, addToast } = useReservationStore();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'upcoming' | 'completed' | 'cancelled'>('upcoming');
  const [guestEmail, setGuestEmail] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [activeQrReservation, setActiveQrReservation] = useState<Reservation | null>(null);

  const { data: reservations = [], isLoading } = useQuery<Reservation[]>({
    queryKey: ['my-reservations', user?.email, lookupEmail],
    queryFn: () => {
      const q = !user && lookupEmail ? `?email=${encodeURIComponent(lookupEmail)}` : '';
      return apiFetch(`/reservations${q}`);
    },
    enabled: Boolean(user || lookupEmail),
  });

  const filtered = reservations.filter((r) => {
    if (tab === 'upcoming') return r.status === 'confirmed' || r.status === 'pending';
    if (tab === 'completed') return r.status === 'completed';
    return r.status === 'cancelled';
  });

  const handleCancel = async (id: number) => {
    try {
      await apiFetch(`/reservations/${id}/cancel`, { method: 'PATCH' });
      addToast('info', 'Reservation cancelled and seats released.');
      queryClient.invalidateQueries({ queryKey: ['my-reservations'] });
    } catch (err: unknown) {
      addToast('error', err instanceof Error ? err.message : 'Failed to cancel reservation');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <Reveal>
      <div className="glass-panel flex flex-col gap-4 rounded-[2rem] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative z-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E50914]">Tickets &amp; History</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">My Reservations</h1>
        </div>

        <div className="glass-pill relative z-10 inline-flex rounded-full p-1">
          {(['upcoming', 'completed', 'cancelled'] as const).map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`relative rounded-full px-5 py-2 text-xs font-bold capitalize transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="my-reservations-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] shadow-lg shadow-[#E50914]/35"
                  />
                )}
                <span className="relative z-10">{t}</span>
              </button>
            );
          })}
        </div>
      </div>
      </Reveal>

      {!user && (
        <Reveal delay={0.05}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setLookupEmail(guestEmail.trim());
          }}
          className="glass-panel mt-6 flex flex-col sm:flex-row gap-3 rounded-[2rem] p-4"
        >
          <div className="relative z-10 flex-1">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-zinc-400" />
            <input
              type="email"
              required
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="Enter your booking email (e.g. customer@cinematic.ph) to view tickets..."
              className="glass-input w-full rounded-full py-2.5 pl-11 pr-4 text-sm text-white placeholder-zinc-400"
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            type="submit"
            className="btn-glow relative z-10 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] px-7 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#E50914]/35 ring-1 ring-white/20 cursor-pointer"
          >
            Find Reservations
          </motion.button>
        </form>
        </Reveal>
      )}

      <Reveal delay={0.08}>
      <div className="mt-8 space-y-4">
        {isLoading ? (
          <div className="glass-card h-44 animate-pulse rounded-[2rem]" />
        ) : filtered.length === 0 ? (
          <div className="glass-panel rounded-[2rem] p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-zinc-500" />
            <p className="mt-3 text-sm text-zinc-400">
              {!user && !lookupEmail
                ? 'Sign in or enter your booking email above to view your reservations.'
                : `No ${tab} reservations found.`}
            </p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
          {filtered.map((res) => (
            <motion.div
              key={res.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              whileHover={{ y: -4, scale: 1.005 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="glass-card flex flex-col gap-5 rounded-[2rem] p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex gap-4">
                {res.poster_url && (
                  <img
                    src={res.poster_url}
                    alt={res.movie_title}
                    className="h-28 w-20 shrink-0 rounded-2xl object-cover border border-white/15"
                  />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#FF4048]">{res.reference_code}</span>
                    <span className="glass-pill rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-200">
                      {res.format}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        res.status === 'confirmed'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : res.status === 'cancelled'
                            ? 'bg-red-500/20 text-red-300'
                            : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {res.status}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold text-white">{res.movie_title}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
                    <MapPin className="h-3.5 w-3.5 text-[#E50914]" />
                    {res.branch_name} · {res.theater_name}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> {res.screening_date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {res.start_time}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {res.seats.map((s) => (
                      <span
                        key={s.seat_code}
                        className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-bold text-zinc-200"
                      >
                        {s.seat_code}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-3 border-t sm:border-t-0 border-white/10 pt-4 sm:pt-0">
                <p className="font-display text-xl font-bold text-white">
                  ₱{Number(res.total_amount).toLocaleString()}
                </p>
                <div className="flex gap-2">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveQrReservation(res)}
                    className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    QR Ticket
                  </motion.button>
                  {res.status === 'confirmed' && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleCancel(res.id)}
                      className="flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/15 px-4 py-2 text-xs font-bold text-red-300 hover:bg-red-500/25 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </motion.button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
          </AnimatePresence>
        )}
      </div>
      </Reveal>

      <AnimatePresence>
        {activeQrReservation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            onClick={() => setActiveQrReservation(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="glass-panel w-full max-w-sm rounded-[2rem] p-6 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-lg font-bold text-white">{activeQrReservation.movie_title}</h3>
              <p className="text-xs text-zinc-400">
                {activeQrReservation.branch_name} · {activeQrReservation.screening_date} {activeQrReservation.start_time}
              </p>
              <div className="my-5 inline-block rounded-3xl bg-white p-4">
                <QRCodeSVG value={activeQrReservation.qr_payload} size={180} />
              </div>
              <p className="font-mono text-sm font-bold text-[#FF4048]">{activeQrReservation.reference_code}</p>
              <p className="mt-1 text-xs text-zinc-400">
                Seats: {activeQrReservation.seats.map((s) => s.seat_code).join(', ')}
              </p>
              <button
                onClick={() => setActiveQrReservation(null)}
                className="glass-pill mt-5 w-full rounded-full py-2.5 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
