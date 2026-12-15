import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, Clock, MapPin, Ticket, Search, XCircle, QrCode } from 'lucide-react';
import { apiFetch } from '../api/client';
import { Reservation } from '../types';
import { useReservationStore } from '../store/useReservationStore';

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E50914]">Tickets &amp; History</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">My Reservations</h1>
        </div>

        {/* Tabs */}
        <div className="inline-flex rounded-xl border border-white/10 bg-[#11131A] p-1">
          {(['upcoming', 'completed', 'cancelled'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize transition cursor-pointer ${
                tab === t ? 'bg-[#E50914] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Guest Email Lookup if not signed in */}
      {!user && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setLookupEmail(guestEmail.trim());
          }}
          className="mt-6 flex flex-col sm:flex-row gap-3 rounded-2xl border border-white/10 bg-[#181B24] p-4"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
            <input
              type="email"
              required
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="Enter your booking email (e.g. customer@cinematic.ph) to view tickets..."
              className="w-full rounded-xl border border-white/10 bg-[#11131A] py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-[#E50914] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#E50914] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#FF4048] cursor-pointer"
          >
            Find Reservations
          </button>
        </form>
      )}

      {/* List */}
      <div className="mt-8 space-y-4">
        {isLoading ? (
          <div className="h-44 animate-pulse rounded-2xl bg-[#181B24]" />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#11131A] p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-zinc-600" />
            <p className="mt-3 text-sm text-zinc-400">
              {!user && !lookupEmail
                ? 'Sign in or enter your booking email above to view your reservations.'
                : `No ${tab} reservations found.`}
            </p>
          </div>
        ) : (
          filtered.map((res) => (
            <div
              key={res.id}
              className="flex flex-col gap-5 rounded-2xl border border-white/10 bg-[#181B24] p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex gap-4">
                {res.poster_url && (
                  <img
                    src={res.poster_url}
                    alt={res.movie_title}
                    className="h-28 w-20 shrink-0 rounded-xl object-cover border border-white/10"
                  />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#FF4048]">{res.reference_code}</span>
                    <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-200">
                      {res.format}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        res.status === 'confirmed'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : res.status === 'cancelled'
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-sky-500/20 text-sky-400'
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
                        className="rounded-md border border-white/10 bg-[#11131A] px-2 py-0.5 text-[11px] font-semibold text-zinc-200"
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
                  <button
                    onClick={() => setActiveQrReservation(res)}
                    className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    QR Ticket
                  </button>
                  {res.status === 'confirmed' && (
                    <button
                      onClick={() => handleCancel(res.id)}
                      className="flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/20 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* QR Modal */}
      {activeQrReservation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setActiveQrReservation(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#181B24] p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-white">{activeQrReservation.movie_title}</h3>
            <p className="text-xs text-zinc-400">
              {activeQrReservation.branch_name} · {activeQrReservation.screening_date} {activeQrReservation.start_time}
            </p>
            <div className="my-5 inline-block rounded-2xl bg-white p-4">
              <QRCodeSVG value={activeQrReservation.qr_payload} size={180} />
            </div>
            <p className="font-mono text-sm font-bold text-[#FF4048]">{activeQrReservation.reference_code}</p>
            <p className="mt-1 text-xs text-zinc-400">
              Seats: {activeQrReservation.seats.map((s) => s.seat_code).join(', ')}
            </p>
            <button
              onClick={() => setActiveQrReservation(null)}
              className="mt-5 w-full rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
