import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  CreditCard,
  Printer,
  ArrowLeft,
  Ticket,
  Calendar,
  Clock,
  MapPin,
} from 'lucide-react';
import { useReservationStore } from '../store/useReservationStore';
import { BOOKING_FEE } from '../components/ReservationSummary';
import { apiFetch } from '../api/client';
import { Reveal } from '../components/MotionFX';

const customerSchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name'),
  email: z.string().email('Please enter a valid email address'),
  contactNumber: z.string().min(7, 'Please enter a valid contact number'),
  paymentMethod: z.enum(['card', 'gcash', 'maya']),
});

interface ConfirmedBooking {
  id: number;
  referenceCode: string;
  subtotal: number;
  bookingFee: number;
  totalAmount: number;
  qrPayload: string;
  seats: Array<{ id: number; seat_code: string; category_name: string; price: number }>;
}

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, selectedShowtime, selectedSeats, clearSeats, addToast } = useReservationStore();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [contactNumber, setContactNumber] = useState(user?.contactNumber || '+63 ');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'gcash' | 'maya'>('card');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);

  if (!selectedShowtime || (selectedSeats.length === 0 && !confirmed)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <Reveal>
          <div className="glass-panel rounded-[2rem] p-10">
            <Ticket className="mx-auto h-12 w-12 text-[#E50914]" />
            <h2 className="mt-4 font-display text-2xl font-bold text-white">No Seats Selected</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Please select a movie showing and choose your seats before proceeding to checkout.
            </p>
            <button
              onClick={() => navigate('/')}
              className="btn-glow mt-6 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] px-7 py-3 text-sm font-bold text-white shadow-lg shadow-[#E50914]/35 ring-1 ring-white/20 cursor-pointer"
            >
              Browse Movies
            </button>
          </div>
        </Reveal>
      </div>
    );
  }

  const subtotal = selectedSeats.reduce((s, seat) => s + Number(seat.price), 0);
  const totalAmount = subtotal + BOOKING_FEE;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = customerSchema.safeParse({ fullName, email, contactNumber, paymentMethod });
    if (!parsed.success) {
      const fieldErrs: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        if (issue.path[0]) fieldErrs[String(issue.path[0])] = issue.message;
      });
      setErrors(fieldErrs);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const res = await apiFetch<ConfirmedBooking>('/reservations', {
        method: 'POST',
        body: JSON.stringify({
          showtimeId: selectedShowtime.id,
          seatIds: selectedSeats.map((s) => s.id),
          customerName: fullName,
          customerEmail: email,
          customerPhone: contactNumber,
          paymentMethod,
        }),
      });
      setConfirmed(res);
      clearSeats();
      addToast('success', `Booking confirmed! Reference: ${res.referenceCode}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Reservation failed';
      addToast('error', message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          className="glass-panel rounded-[2rem] p-6 sm:p-10"
        >
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.25em] text-emerald-400">
              Reservation Confirmed
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
              Your E-Ticket is Ready
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Present this QR code at the cinema entrance for express entry.
            </p>
          </div>

          <div className="glass-card mt-8 grid grid-cols-1 gap-6 rounded-[2rem] p-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-zinc-400">Reservation Reference</p>
                <p className="font-display text-2xl font-extrabold tracking-wider text-[#FF4048]">
                  {confirmed.referenceCode}
                </p>
              </div>

              <div>
                <h2 className="font-display text-xl font-bold text-white">{selectedShowtime.movie_title}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-300">
                  <MapPin className="h-4 w-4 text-[#E50914]" />
                  {selectedShowtime.branch_name} · Theater {selectedShowtime.theater_number} ({selectedShowtime.format})
                </p>
                <div className="mt-2 flex flex-wrap gap-4 text-sm text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-zinc-400" /> {selectedShowtime.screening_date}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-zinc-400" /> {selectedShowtime.start_time}
                  </span>
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <p className="text-xs uppercase tracking-wider text-zinc-400">Reserved Seats</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {confirmed.seats.map((s) => (
                    <span
                      key={s.seat_code}
                      className="rounded-full border border-[#E50914]/40 bg-[#E50914]/20 px-3.5 py-1 text-xs font-bold text-white"
                    >
                      {s.seat_code} ({s.category_name})
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex justify-between border-t border-white/10 pt-3 text-sm">
                <span className="text-zinc-400">Total Paid</span>
                <span className="font-display text-lg font-bold text-white">
                  ₱{confirmed.totalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-4 text-center">
              <QRCodeSVG value={confirmed.qrPayload} size={156} level="M" />
              <p className="mt-2 font-mono text-xs font-bold text-zinc-900">{confirmed.referenceCode}</p>
            </div>
          </div>

          <div className="no-print mt-8 flex flex-wrap items-center justify-center gap-4">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => window.print()}
              className="glass-pill flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white hover:bg-white/15 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Print / Save Ticket PDF
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              onClick={() => navigate('/my-reservations')}
              className="btn-glow rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] px-7 py-3 text-sm font-bold text-white shadow-lg shadow-[#E50914]/35 ring-1 ring-white/20 cursor-pointer"
            >
              View My Reservations
            </motion.button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <button
        onClick={() => navigate(`/reserve/${selectedShowtime.id}`)}
        className="glass-pill mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Seat Selection
      </button>

      <Reveal>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleConfirm}
          className="glass-panel lg:col-span-7 rounded-[2rem] p-6 sm:p-8 space-y-6"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E50914]">Step 3</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-white">Customer Information &amp; Payment</h1>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Marco Reyes"
                className="glass-input w-full rounded-2xl px-4 py-3 text-sm text-white placeholder-zinc-500"
              />
              {errors.fullName && <p className="mt-1 text-xs text-[#FF4048]">{errors.fullName}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="marco@example.com"
                className="glass-input w-full rounded-2xl px-4 py-3 text-sm text-white placeholder-zinc-500"
              />
              {errors.email && <p className="mt-1 text-xs text-[#FF4048]">{errors.email}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Contact Number</label>
              <input
                type="text"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                placeholder="+63 917 888 2026"
                className="glass-input w-full rounded-2xl px-4 py-3 text-sm text-white placeholder-zinc-500"
              />
              {errors.contactNumber && <p className="mt-1 text-xs text-[#FF4048]">{errors.contactNumber}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-2">Payment Method</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'card', label: 'Credit / Debit Card' },
                  { id: 'gcash', label: 'GCash' },
                  { id: 'maya', label: 'Maya' },
                ].map((pm) => {
                  const active = paymentMethod === pm.id;
                  return (
                    <motion.button
                      whileHover={{ scale: 1.03, y: -1 }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                      type="button"
                      key={pm.id}
                      onClick={() => setPaymentMethod(pm.id as 'card' | 'gcash' | 'maya')}
                      className={`relative flex items-center justify-center gap-2 rounded-full border py-3 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'border-[#E50914] text-white shadow-[0_10px_24px_-6px_rgba(229,9,20,0.45)]'
                          : 'glass-pill text-zinc-300 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="payment-method-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[#E50914]/25 ring-1 ring-white/20"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-2">
                        <CreditCard className="h-3.5 w-3.5" />
                        {pm.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            type="submit"
            disabled={submitting}
            className="btn-glow w-full rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] py-4 text-sm font-bold text-white shadow-xl shadow-[#E50914]/40 ring-1 ring-white/20 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Confirming Reservation...' : `Confirm Reservation · ₱${totalAmount.toLocaleString()}`}
          </motion.button>
        </form>

        <div className="glass-panel lg:col-span-5 rounded-[2rem] p-6 h-fit">
          <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-3">
            Booking Review
          </h2>
          <div className="mt-4 space-y-3 text-sm">
            <p className="font-bold text-white text-base">{selectedShowtime.movie_title}</p>
            <p className="text-zinc-400">
              {selectedShowtime.branch_name} · Theater {selectedShowtime.theater_number} ({selectedShowtime.format})
            </p>
            <p className="text-zinc-400">
              {selectedShowtime.screening_date} at {selectedShowtime.start_time}
            </p>
            <div className="border-t border-white/10 pt-3 space-y-2">
              {selectedSeats.map((s) => (
                <div key={s.id} className="glass-pill flex justify-between rounded-full px-3.5 py-1.5 text-xs">
                  <span className="text-zinc-200">
                    Seat {s.seat_code} ({s.category_name})
                  </span>
                  <span className="text-white font-bold">₱{s.price}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-white/10 pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal</span>
                <span>₱{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Booking Fee</span>
                <span>₱{BOOKING_FEE}</span>
              </div>
              <div className="flex justify-between pt-2 font-display text-lg font-bold text-white">
                <span>Total</span>
                <span className="text-[#FF4048]">₱{totalAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      </Reveal>
    </div>
  );
};
