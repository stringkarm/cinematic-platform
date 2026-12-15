import React from 'react';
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
    <div className="flex flex-col rounded-2xl border border-white/10 bg-[#181B24] p-5 shadow-2xl">
      {/* Movie Info */}
      <div className="flex gap-3.5 border-b border-white/10 pb-4">
        {showtime.poster_url && (
          <img
            src={showtime.poster_url}
            alt={showtime.movie_title}
            className="h-20 w-14 shrink-0 rounded-lg object-cover border border-white/10"
          />
        )}
        <div className="min-w-0">
          <span className="inline-block rounded bg-[#E50914]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#FF4048]">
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
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Selected Seats ({selectedSeats.length})
          </h4>
          {selectedSeats.length > 0 && (
            <button
              onClick={onClearSeats}
              className="flex items-center gap-1 text-xs text-zinc-400 hover:text-[#FF4048] transition cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove All
            </button>
          )}
        </div>

        {selectedSeats.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 bg-[#11131A]/70 p-4 text-center text-xs text-zinc-500">
            Click any available seat in the 3D theater or 2D map to add it to your reservation.
          </div>
        ) : (
          <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
            {selectedSeats.map((seat) => (
              <div
                key={seat.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#11131A] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <Ticket className="h-3.5 w-3.5 text-[#E50914]" />
                  <span className="font-bold text-white">Seat {seat.seat_code}</span>
                  <span className="text-zinc-400">– {seat.category_name}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-white">₱{seat.price}</span>
                  <button
                    onClick={() => onRemoveSeat(seat.id)}
                    className="text-zinc-500 hover:text-[#FF4048] cursor-pointer"
                    title={`Remove Seat ${seat.seat_code}`}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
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
        <button
          disabled={selectedSeats.length === 0}
          onClick={onContinue}
          className={`flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition ${
            selectedSeats.length > 0
              ? 'bg-[#E50914] text-white shadow-xl shadow-[#E50914]/30 hover:bg-[#FF4048] cursor-pointer'
              : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
          }`}
        >
          Continue Booking
          <ArrowRight className="h-4 w-4" />
        </button>
        <button
          onClick={onBack}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/5 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Showtimes
        </button>
      </div>
    </div>
  );
};
