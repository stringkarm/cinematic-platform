import React from 'react';
import { motion } from 'framer-motion';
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

  const dx = 0 - inspectedSeat.pos_x;
  const dy = 4.2 - (inspectedSeat.pos_y + 1.05);
  const dz = -10.5 - inspectedSeat.pos_z;

  const distanceMeters = Math.sqrt(dx * dx + dy * dy + dz * dz).toFixed(1);
  const horizontalAngleDeg = Math.abs((Math.atan2(dx, Math.abs(dz)) * 180) / Math.PI).toFixed(1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 18, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 340, damping: 26 }}
      className="glass-panel pointer-events-auto w-full max-w-sm rounded-[2rem] p-5"
    >
      <div className="flex items-start justify-between border-b border-white/10 pb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF4048]">
            {isPreviewActive ? 'Live Seat Perspective Active' : 'View From This Seat'}
          </p>
          <h3 className="mt-0.5 font-display text-lg font-bold text-white">
            Your View from Seat {inspectedSeat.seat_code}
          </h3>
        </div>
        <button
          onClick={onClose}
          className="glass-pill rounded-full p-1.5 text-zinc-300 hover:text-white cursor-pointer"
          title="Close preview panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-xs">
        <div className="glass-card rounded-2xl p-3">
          <p className="text-zinc-400">Row / Seat</p>
          <p className="mt-0.5 font-bold text-white">
            Row {inspectedSeat.row_label} · #{inspectedSeat.seat_number}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-3">
          <p className="text-zinc-400">Category</p>
          <p className="mt-0.5 font-bold text-[#D6A84F]">
            {inspectedSeat.category_name} (₱{inspectedSeat.price})
          </p>
        </div>
        <div className="glass-card rounded-2xl p-3">
          <p className="flex items-center gap-1 text-zinc-400">
            <Ruler className="h-3 w-3 text-[#E50914]" /> Distance
          </p>
          <p className="mt-0.5 font-bold text-white">{distanceMeters} m from screen</p>
        </div>
        <div className="glass-card rounded-2xl p-3">
          <p className="flex items-center gap-1 text-zinc-400">
            <Compass className="h-3 w-3 text-[#E50914]" /> Viewing Angle
          </p>
          <p className="mt-0.5 font-bold text-white">{horizontalAngleDeg}° off-center</p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2.5">
        {!isPreviewActive ? (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onPreviewSeat}
            className="glass-pill flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
          >
            <Eye className="h-4 w-4 text-[#FF4048]" />
            Preview This Seat (3D Camera)
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onReturnToTheater}
            className="glass-pill flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-sky-400" />
            Return to Theater View
          </motion.button>
        )}

        <motion.button
          whileHover={inspectedSeat.status === 'available' ? { scale: 1.02 } : undefined}
          whileTap={inspectedSeat.status === 'available' ? { scale: 0.97 } : undefined}
          disabled={inspectedSeat.status !== 'available'}
          onClick={onToggleSelect}
          className={`flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition ${
            inspectedSeat.status !== 'available'
              ? 'bg-zinc-800/80 text-zinc-500 cursor-not-allowed'
              : isSelected
                ? 'border border-[#E50914] bg-[#E50914]/25 text-white hover:bg-[#E50914]/35 cursor-pointer'
                : 'btn-glow bg-gradient-to-r from-[#E50914] to-[#FF4048] text-white shadow-lg shadow-[#E50914]/35 ring-1 ring-white/20 cursor-pointer'
          }`}
        >
          <Check className="h-4 w-4" />
          {inspectedSeat.status !== 'available'
            ? 'Seat Unavailable'
            : isSelected
              ? 'Deselect This Seat'
              : 'Select This Seat'}
        </motion.button>
      </div>
    </motion.div>
  );
};
