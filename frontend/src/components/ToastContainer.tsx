import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useReservationStore } from '../store/useReservationStore';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useReservationStore();

  return (
    <div className="no-print fixed bottom-20 right-6 z-[100] flex flex-col gap-2.5 max-w-sm">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="glass-panel flex items-center gap-3 rounded-full px-5 py-3 shadow-2xl border-white/20"
          >
            {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />}
            {toast.type === 'error' && <AlertCircle className="h-5 w-5 shrink-0 text-[#FF4048]" />}
            {toast.type === 'info' && <Info className="h-5 w-5 shrink-0 text-sky-400" />}
            <p className="text-xs font-medium text-zinc-100">{toast.text}</p>
            <button
              onClick={() => removeToast(toast.id)}
              className="ml-auto rounded-full p-1 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
