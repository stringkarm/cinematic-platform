import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, ArrowRight, ArrowLeft, Ticket, MapPin, Calendar, Clock } from 'lucide-react';
import { Seat, Showtime } from '../types';

interface ReservationSummaryProps {
  showtime: Showtime;
  selectedSeats: Seat[];
  onRemoveSeat: (seatId: number) => void;
  onClearSeats: () => void;
  onContinue: () => void;
  onBack: () => void;
}

export const BOOKING_FEE = 30;

export const ReservationSummary: React.FC<ReservationSummaryProps> = ({
  showtime,
  selectedSeats,
  onRemoveSeat,
  onClearSeats,
  onContinue,
  onBack,
}) => {
  const subtotal = selectedSeats.reduce((sum, s) => sum + Number(s.price), 0);
  const bookingFee = selectedSeats.length > 0 ? BOOKING_FEE : 0;
  const totalAmount = subtotal + bookingFee;

  return (
    <div className="glass-panel flex flex-col rounded-[2rem] p-5 sm:p-6">
      {/* Movie Info */}
      <div className="flex gap-3.5 border-b border-white/10 pb-4">
        {showtime.poster_url && (
          <img
            src={showtime.poster_url}
            alt={showtime.movie_title}
            className="h-20 w-14 shrink-0 rounded-2xl object-cover border border-white/15"
          />
        )}
        <div className="min-w-0">
          <span className="inline-block rounded-full bg-[#E50914]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#FF4048]">
            {showtime.format}
          </span>
          <h3 className="mt-1 truncate font-display text-base font-bold text-white">
            {showtime.movie_title}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-zinc-400">
            <MapPin className="h-3.5 w-3.5 text-[#E50914]" />
            {showtime.branch_name} · T{showtime.theater_number}
          </p>
          <div className="mt-1 flex items-center gap-3 text-xs text-zinc-400">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" /> {showtime.screening_date}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {showtime.start_time}
            </span>
          </div>
        </div>
      </div>

      {/* Selected Seats */}
      <div className="py-4 border-b border-white/10">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Selected Seats ({selectedSeats.length})
          </h4>
          {selectedSeats.length > 0 && (
            <button
              onClick={onClearSeats}
              className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-zinc-400 hover:bg-white/10 hover:text-[#FF4048] transition cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove All
            </button>
          )}
        </div>

        {selectedSeats.length === 0 ? (
          <div className="glass-card rounded-2xl border-dashed p-4 text-center text-xs text-zinc-400">
            Click any available seat in the 3D theater or 2D map to add it to your reservation.
          </div>
        ) : (
          <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
            <AnimatePresence initial={false}>
              {selectedSeats.map((seat) => (
                <motion.div
                  key={seat.id}
                  layout
                  initial={{ opacity: 0, x: -12, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 16, scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                  className="glass-pill flex items-center justify-between rounded-2xl px-3.5 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Ticket className="h-3.5 w-3.5 text-[#E50914]" />
                    <span className="font-bold text-white">Seat {seat.seat_code}</span>
                    <span className="text-zinc-400">– {seat.category_name}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-white">₱{seat.price}</span>
                    <button
                      onClick={() => onRemoveSeat(seat.id)}
                      className="flex h-5 w-5 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-[#FF4048] cursor-pointer"
                      title={`Remove Seat ${seat.seat_code}`}
                    >
                      ×
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Price Breakdown */}
      <div className="space-y-2 py-4 text-sm">
        <div className="flex justify-between text-zinc-400">
          <span>Subtotal ({selectedSeats.length} seats)</span>
          <span className="text-white">₱{subtotal.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-zinc-400">
          <span>Booking Fee</span>
          <span className="text-white">₱{bookingFee.toLocaleString()}</span>
        </div>
        <div className="flex justify-between border-t border-white/10 pt-3 font-display text-lg font-bold text-white">
          <span>Total Amount</span>
          <span className="text-[#FF4048]">₱{totalAmount.toLocaleString()}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2.5 pt-2">
        <motion.button
          whileHover={selectedSeats.length > 0 ? { scale: 1.02 } : undefined}
          whileTap={selectedSeats.length > 0 ? { scale: 0.97 } : undefined}
          disabled={selectedSeats.length === 0}
          onClick={onContinue}
          className={`flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold transition ${
            selectedSeats.length > 0
              ? 'btn-glow bg-gradient-to-r from-[#E50914] to-[#FF4048] text-white shadow-xl shadow-[#E50914]/35 ring-1 ring-white/20 cursor-pointer'
              : 'bg-zinc-800/80 text-zinc-500 cursor-not-allowed'
          }`}
        >
          Continue Booking
          <ArrowRight className="h-4 w-4" />
        </motion.button>
        <button
          onClick={onBack}
          className="glass-pill flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Showtimes
        </button>
      </div>
    </div>
  );
};
