import React from 'react';
import { motion } from 'framer-motion';
import { Eye } from 'lucide-react';
import { Seat } from '../types';

interface SeatMap2DProps {
  seats: Seat[];
  selectedSeatIds: number[];
  inspectedSeatId?: number | null;
  onSeatClick: (seat: Seat) => void;
  onPreviewIn3D?: (seat: Seat) => void;
}

export const SeatMap2D: React.FC<SeatMap2DProps> = ({
  seats,
  selectedSeatIds,
  inspectedSeatId,
  onSeatClick,
  onPreviewIn3D,
}) => {
  const rowsMap = new Map<string, Seat[]>();
  for (const s of seats) {
    if (!rowsMap.has(s.row_label)) {
      rowsMap.set(s.row_label, []);
    }
    rowsMap.get(s.row_label)!.push(s);
  }
  const rows = Array.from(rowsMap.entries());

  return (
    <div className="glass-panel flex flex-col items-center justify-center rounded-[2rem] p-6 sm:p-8 overflow-x-auto">
      {/* Curved Screen with Atmospheric Light Cone */}
      <div className="relative z-10 mb-10 w-full max-w-xl text-center">
        <div className="relative mx-auto w-4/5">
          <svg viewBox="0 0 400 28" className="w-full overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id="screenArc" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(56, 189, 248, 0.15)" />
                <stop offset="50%" stopColor="rgba(186, 230, 253, 0.95)" />
                <stop offset="100%" stopColor="rgba(56, 189, 248, 0.15)" />
              </linearGradient>
            </defs>
            <path
              d="M 10 20 Q 200 2 390 20"
              fill="none"
              stroke="url(#screenArc)"
              strokeWidth="5"
              strokeLinecap="round"
              style={{ filter: 'drop-shadow(0 0 12px rgba(56, 189, 248, 0.65))' }}
            />
          </svg>
          <div className="pointer-events-none mx-auto -mt-2 h-10 w-full bg-gradient-to-b from-sky-400/20 to-transparent blur-xl" />
        </div>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.35em] text-zinc-400">
          Projection Screen
        </p>
      </div>

      {/* Seat Rows */}
      <div className="relative z-10 space-y-3">
        {rows.map(([rowLabel, rowSeats]) => {
          const half = Math.ceil(rowSeats.length / 2);
          const leftSeats = rowSeats.slice(0, half);
          const rightSeats = rowSeats.slice(half);
          const categoryLabel = rowSeats[0]?.category_name;

          return (
            <div key={rowLabel} className="flex items-center gap-3">
              <span className="glass-pill flex h-7 w-7 items-center justify-center rounded-full font-display text-xs font-bold text-zinc-300">
                {rowLabel}
              </span>

              <div className="flex items-center gap-1.5 sm:gap-2">
                {leftSeats.map((seat) => (
                  <SeatButton2D
                    key={seat.id}
                    seat={seat}
                    isSelected={selectedSeatIds.includes(seat.id)}
                    isInspected={inspectedSeatId === seat.id}
                    onClick={() => onSeatClick(seat)}
                    onPreview={onPreviewIn3D ? () => onPreviewIn3D(seat) : undefined}
                  />
                ))}
              </div>

              <div className="w-6 sm:w-10 text-center text-[10px] text-zinc-600 select-none">•</div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                {rightSeats.map((seat) => (
                  <SeatButton2D
                    key={seat.id}
                    seat={seat}
                    isSelected={selectedSeatIds.includes(seat.id)}
                    isInspected={inspectedSeatId === seat.id}
                    onClick={() => onSeatClick(seat)}
                    onPreview={onPreviewIn3D ? () => onPreviewIn3D(seat) : undefined}
                  />
                ))}
              </div>

              <span className="w-16 text-right text-[10px] font-semibold text-zinc-400 hidden sm:inline">
                {categoryLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SeatButton2DProps {
  seat: Seat;
  isSelected: boolean;
  isInspected: boolean;
  onClick: () => void;
  onPreview?: () => void;
}

const SeatButton2D: React.FC<SeatButton2DProps> = ({
  seat,
  isSelected,
  isInspected,
  onClick,
  onPreview,
}) => {
  const isOccupied = seat.status === 'occupied';
  const isHeld = seat.status === 'temporarily_reserved';
  const disabled = isOccupied || isHeld;

  let colorClasses = 'bg-[#64748B]/25 border-[#64748B]/60 text-zinc-200 hover:border-white';
  if (isOccupied) {
    colorClasses = 'bg-[#333640]/80 border-[#333640] text-zinc-600 cursor-not-allowed';
  } else if (isHeld) {
    colorClasses = 'bg-amber-500/20 border-amber-500/50 text-amber-300 cursor-not-allowed';
  } else if (isSelected) {
    colorClasses = 'bg-[#E50914] border-[#FF4048] text-white shadow-[0_0_22px_rgba(229,9,20,0.65)] ring-1 ring-white/30 animate-pulse';
  } else if (seat.category_name === 'VIP') {
    colorClasses = 'bg-[#D6A84F]/20 border-[#D6A84F]/70 text-[#D6A84F] hover:bg-[#D6A84F]/35';
  } else if (seat.category_name === 'Premium') {
    colorClasses = 'bg-sky-500/15 border-sky-400/60 text-sky-300 hover:bg-sky-500/30';
  } else if (seat.category_name === 'Couple') {
    colorClasses = 'bg-pink-500/15 border-pink-400/60 text-pink-300 hover:bg-pink-500/30';
  }

  return (
    <div className="group relative">
      <motion.button
        type="button"
        whileHover={!disabled ? { scale: 1.15, y: -3 } : undefined}
        whileTap={!disabled ? { scale: 0.9 } : undefined}
        transition={{ type: 'spring', stiffness: 420, damping: 20 }}
        disabled={disabled}
        onClick={onClick}
        title={`Seat ${seat.seat_code} (${seat.category_name}) - ₱${seat.price}`}
        className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-2xl border text-[11px] font-bold backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] transition-colors ${colorClasses} ${
          isInspected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#11131A]' : ''
        } ${!disabled ? 'cursor-pointer' : ''}`}
      >
        {seat.seat_number}
      </motion.button>

      {onPreview && !disabled && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPreview();
          }}
          title={`View from Seat ${seat.seat_code} in 3D`}
          className="absolute -top-2 -right-2 hidden h-5 w-5 items-center justify-center rounded-full bg-white text-black shadow-md group-hover:flex cursor-pointer"
        >
          <Eye className="h-3 w-3" />
        </button>
      )}
    </div>
  );
};
