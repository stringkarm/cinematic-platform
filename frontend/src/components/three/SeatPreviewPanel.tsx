import React from 'react';
import { Eye, RotateCcw, Check, X, Compass, Ruler } from 'lucide-react';
import { Seat } from '../../types';

interface SeatPreviewPanelProps {
  inspectedSeat: Seat | null;
  isPreviewActive: boolean;
  isSelected: boolean;
  onPreviewSeat: () => void;
  onReturnToTheater: () => void;
  onToggleSelect: () => void;
  onClose: () => void;
}

export const SeatPreviewPanel: React.FC<SeatPreviewPanelProps> = ({
  inspectedSeat,
  isPreviewActive,
  isSelected,
  onPreviewSeat,
  onReturnToTheater,
  onToggleSelect,
  onClose,
}) => {
  if (!inspectedSeat) return null;

  // Calculate exact 3D distance and viewing angle from seat eye-level to screen center (0, 4.2, -10.5)
  const dx = 0 - inspectedSeat.pos_x;
  const dy = 4.2 - (inspectedSeat.pos_y + 1.05);
  const dz = -10.5 - inspectedSeat.pos_z;

  const distanceMeters = Math.sqrt(dx * dx + dy * dy + dz * dz).toFixed(1);
  const horizontalAngleDeg = Math.abs((Math.atan2(dx, Math.abs(dz)) * 180) / Math.PI).toFixed(1);

  return (
    <div className="pointer-events-auto w-full max-w-sm rounded-2xl border border-white/15 bg-[#11131A]/90 p-4 shadow-2xl backdrop-blur-xl">
      <div className="flex items-start justify-between border-b border-white/10 pb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E50914]">
            {isPreviewActive ? 'Live Seat Perspective Active' : 'View From This Seat'}
          </p>
          <h3 className="mt-0.5 font-display text-lg font-bold text-white">
            Your View from Seat {inspectedSeat.seat_code}
          </h3>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
          title="Close preview panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl border border-white/10 bg-[#181B24] p-2.5">
          <p className="text-zinc-400">Row / Seat</p>
          <p className="mt-0.5 font-semibold text-white">
            Row {inspectedSeat.row_label} · #{inspectedSeat.seat_number}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#181B24] p-2.5">
          <p className="text-zinc-400">Category</p>
          <p className="mt-0.5 font-semibold text-[#D6A84F]">
            {inspectedSeat.category_name} (₱{inspectedSeat.price})
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#181B24] p-2.5">
          <p className="flex items-center gap-1 text-zinc-400">
            <Ruler className="h-3 w-3 text-[#E50914]" /> Distance
          </p>
          <p className="mt-0.5 font-semibold text-white">{distanceMeters} m from screen</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#181B24] p-2.5">
          <p className="flex items-center gap-1 text-zinc-400">
            <Compass className="h-3 w-3 text-[#E50914]" /> Viewing Angle
          </p>
          <p className="mt-0.5 font-semibold text-white">{horizontalAngleDeg}° off-center</p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {!isPreviewActive ? (
          <button
            onClick={onPreviewSeat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 border border-white/20 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
          >
            <Eye className="h-4 w-4 text-[#FF4048]" />
            Preview This Seat (3D Camera)
          </button>
        ) : (
          <button
            onClick={onReturnToTheater}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 border border-white/20 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-sky-400" />
            Return to Theater View
          </button>
        )}

        <button
          disabled={inspectedSeat.status !== 'available'}
          onClick={onToggleSelect}
          className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
            inspectedSeat.status !== 'available'
              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              : isSelected
                ? 'border border-[#E50914] bg-[#E50914]/20 text-white hover:bg-[#E50914]/30 cursor-pointer'
                : 'bg-[#E50914] text-white shadow-lg shadow-[#E50914]/25 hover:bg-[#FF4048] cursor-pointer'
          }`}
        >
          <Check className="h-4 w-4" />
          {inspectedSeat.status !== 'available'
            ? 'Seat Unavailable'
            : isSelected
              ? 'Deselect This Seat'
              : 'Select This Seat'}
        </button>
      </div>
    </div>
  );
};
